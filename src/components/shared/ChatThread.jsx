import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useBackHandler } from '../../utils/backStack';
import { ArrowLeft, Search, Send, Copy, Check, CheckCheck, X, Clock, Reply, ImagePlus, Camera } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useData } from '../../context/DataContext';
import { useLang } from '../../context/LanguageContext';
import { CATEGORIES } from '../../context/DataContext';
const catName = (id) => (CATEGORIES.find(c => c.id === id) || { label: id || 'Misc' }).label;
import { CatIcon } from './ui';
import { markSeen } from '../../utils/chatSeen';
import { notifyChatMessage } from '../../utils/notify';
import { prettyDate, toKey } from '../../utils/finance';
import { toast } from './toast';
import { compressImage } from '../../utils/image';

const EMOJIS = ['❤️', '👍', '😂', '😮', '🙏', '😢'];
const DOC_LIMIT = 900_000; // Firestore documents hold up to ~1 MB; keep a safety margin.

const QUICK = {
  viewer: ['Ye kis cheez ka tha?', 'Theek hai 👍', 'Bill dikhao', 'Thoda kam kharch karo 🙏'],
  admin: ['Ji Papa, zaroori tha 🙏', 'Bill attach kar diya hai', 'Theek hai 👍', 'Agle mahine dhyan rakhunga'],
};

function timeOf(iso) {
  return new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}
function dayOf(iso, lang, t) {
  const d = new Date(iso);
  const today = new Date();
  const y = new Date(); y.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return t('Today');
  if (d.toDateString() === y.toDateString()) return t('Yesterday');
  return d.toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
}
function highlight(text, q) {
  if (!q) return text;
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0) return text;
  return <>{text.slice(0, i)}<mark>{text.slice(i, i + q.length)}</mark>{highlight(text.slice(i + q.length), q)}</>;
}

/**
 * Full-screen WhatsApp-style conversation about one transaction (queries/{txId}).
 * Messages are appended atomically; reactions live beside the thread (never rewriting it).
 */
export default function ChatThread({ tx, role, onClose }) {
  const { queries, addQuery, chatReactions, reactToMessage } = useData();
  const { t, lang } = useLang();
  const me = role === 'admin' ? 'admin' : 'viewer';
  const thread = useMemo(() => [...(queries[tx.id] || [])].sort((a, b) => (a.time || '').localeCompare(b.time || '')), [queries, tx.id]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [searchOn, setSearchOn] = useState(false);
  const [q, setQ] = useState('');
  const [sheet, setSheet] = useState(null);
  const [pressed, setPressed] = useState(null);
  const [replyTo, setReplyTo] = useState(null);
  const [pending, setPending] = useState(null);   // { data, caption }
  const [viewer, setViewer] = useState(null);     // full-screen image
  const [burst, setBurst] = useState(null);       // index showing the heart animation
  const [drag, setDrag] = useState({ i: null, dx: 0 });
  // Phone Back closes the top-most layer: photo viewer → photo send → menu → search → the chat itself.
  useBackHandler(true, onClose);
  useBackHandler(searchOn, () => { setSearchOn(false); setQ(''); });
  useBackHandler(sheet !== null, () => setSheet(null));
  useBackHandler(!!pending, () => setPending(null));
  useBackHandler(!!viewer, () => setViewer(null));
  const fileRef = useRef(null);
  const camRef = useRef(null);
  const lastTap = useRef({ i: null, t: 0 });
  const dragStart = useRef(null);
  const rx = chatReactions?.[tx.id] || {};
  const rootRef = useRef(null);

  // Keyboard handling (like WhatsApp): the screen shrinks to the visible area above the keyboard,
  // so the header stays fixed on top and only the messages scroll.
  useEffect(() => {
    const vv = window.visualViewport;
    const el = rootRef.current;
    if (!vv || !el) return undefined;
    const fit = () => {
      el.style.height = `${vv.height}px`;
      el.style.transform = `translateY(${vv.offsetTop}px)`;
      const body = bodyRef.current;
      if (body && document.activeElement === taRef.current) body.scrollTop = body.scrollHeight;
    };
    fit();
    vv.addEventListener('resize', fit);
    vv.addEventListener('scroll', fit);
    return () => { vv.removeEventListener('resize', fit); vv.removeEventListener('scroll', fit); };
  }, []);
  const bodyRef = useRef(null);
  const taRef = useRef(null);
  const pressTimer = useRef(null);
  const lastCount = useRef(0);

  const lastTime = thread.length ? thread[thread.length - 1].time : null;
  // Opening (or receiving while open) marks the thread as seen on this device.
  useEffect(() => { if (lastTime) markSeen(role, tx.id, lastTime); }, [lastTime, role, tx.id]);

  // Auto-scroll to the newest message.
  useLayoutEffect(() => {
    const el = bodyRef.current;
    if (!el) return;
    const first = lastCount.current === 0;
    if (thread.length !== lastCount.current) {
      el.scrollTo({ top: el.scrollHeight, behavior: first ? 'auto' : 'smooth' });
      lastCount.current = thread.length;
    }
  }, [thread.length]);

  // Close on Escape; lock background scroll.
  useEffect(() => {
    const onKey = (e) => { if (e.key !== 'Escape') return; if (viewer) setViewer(null); else if (pending) setPending(null); else if (sheet !== null) setSheet(null); else onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, sheet, viewer, pending]);

  // Search: jump to first match.
  useEffect(() => {
    if (!q) return;
    const el = bodyRef.current?.querySelector('mark');
    el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [q]);

  async function send(msgText, image) {
    const body = (msgText ?? text).trim();
    if ((!body && !image) || sending) return;
    if (image) {
      const size = JSON.stringify(thread).length + image.length;
      if (size > DOC_LIMIT) { toast(t('This chat is full of photos'), { type: 'error', sub: t('Send the photo in a new entry’s chat') }); return; }
    }
    const reply = replyTo ? { time: replyTo.time, from: replyTo.from, text: (replyTo.text || (replyTo.image ? '📷' : '')).slice(0, 90) } : null;
    setSending(true);
    if (!image) setText('');
    setReplyTo(null);
    if (taRef.current && !image) taRef.current.style.height = '';
    try {
      await addQuery(tx.id, me, body, { image, replyTo: reply });
      notifyChatMessage(me, body || '📷 Photo', tx.note || t(catName(tx.category)));
      if (image) setPending(null);
    } catch (err) {
      console.error(err);
      if (!image) setText(body);
      setReplyTo(replyTo);
      toast(t('Message not sent'), { type: 'error', sub: t('Check your internet and try again') });
    } finally {
      setSending(false);
    }
  }

  async function pickImage(e) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      const data = await compressImage(f);
      setPending({ data, caption: '' });
    } catch {
      toast(t('Could not open this photo'), { type: 'error' });
    }
  }

  function myReaction(m) {
    return rx[m.time]?.[me] || null;
  }
  async function react(m, emoji) {
    const cur = myReaction(m);
    try {
      await reactToMessage(tx.id, m.time, me, cur === emoji ? null : emoji);
    } catch (err) {
      console.error(err);
      toast(t('Reaction not saved'), { type: 'error', sub: t('Check your internet and try again') });
    }
  }
  function onBubbleTap(i, m) {
    const now = Date.now();
    if (lastTap.current.i === i && now - lastTap.current.t < 320) {
      lastTap.current = { i: null, t: 0 };
      if (myReaction(m) !== '❤️') { react(m, '❤️'); setBurst(i); setTimeout(() => setBurst(null), 800); }
      return;
    }
    lastTap.current = { i, t: now };
  }
  // Swipe right on a bubble → reply.
  function dragDown(i, e) { dragStart.current = { i, x: e.clientX, y: e.clientY }; }
  function dragMove(i, e) {
    const st = dragStart.current;
    if (!st || st.i !== i) return;
    const dx = e.clientX - st.x;
    if (Math.abs(e.clientY - st.y) > 30) { dragStart.current = null; setDrag({ i: null, dx: 0 }); return; }
    if (dx > 6) { clearTimeout(pressTimer.current); setDrag({ i, dx: Math.min(dx, 80) }); }
  }
  function dragUp(i, m) {
    if (drag.i === i && drag.dx > 55) { setReplyTo(m); taRef.current?.focus(); if (navigator.vibrate) navigator.vibrate(10); }
    dragStart.current = null;
    setDrag({ i: null, dx: 0 });
  }

  function startPress(i) {
    clearTimeout(pressTimer.current);
    setPressed(i);
    pressTimer.current = setTimeout(() => { setSheet(i); setPressed(null); if (navigator.vibrate) navigator.vibrate(12); }, 420);
  }
  function endPress() { clearTimeout(pressTimer.current); setPressed(null); }

  const matches = q ? thread.filter((m) => (m.text || '').toLowerCase().includes(q.toLowerCase())).length : 0;
  const note = lang === 'hi' && tx.note_hi ? tx.note_hi : tx.note;
  const title = tx.type === 'credit' ? t(role === 'viewer' ? 'Money you sent' : 'Received from Papa') : (note || t(catName(tx.category)));
  let lastDay = '';

  return createPortal(
    <div className="chat-screen" ref={rootRef} role="dialog" aria-modal="true" aria-label={title}>
      <header className="chat-head">
        <button className="back" onClick={onClose} aria-label={t('Back')}><ArrowLeft size={20} /></button>
        <CatIcon category={tx.category} type={tx.type} size={40} />
        <div className="chat-head-info">
          <b>{title}</b>
          <small>{role === 'admin' ? t('Chat with Papa') : t('Chat with son')} · {prettyDate(tx.date, lang, { day: 'numeric', month: 'short' })}</small>
        </div>
        <span className="amt">₹{Number(tx.amount).toLocaleString('en-IN')}</span>
        <button className="back" onClick={() => { setSearchOn((s) => !s); setQ(''); }} aria-label={t('Search messages')}>
          {searchOn ? <X size={18} /> : <Search size={18} />}
        </button>
      </header>
      {searchOn && (
        <div className="chat-search">
          <input className="input" autoFocus placeholder={t('Search messages')} value={q} onChange={(e) => setQ(e.target.value)} />
          {q && <div style={{ color: 'rgba(226,232,240,.75)', fontSize: 12, marginTop: 6 }}>{matches} {t('found')}</div>}
        </div>
      )}

      <div className="chat-body" ref={bodyRef}>
        <div className="chat-tx-card">
          <CatIcon category={tx.category} type={tx.type} size={34} />
          <div>
            <b>{title}</b>
            <small>{prettyDate(tx.date, lang)} · ₹{Number(tx.amount).toLocaleString('en-IN')}</small>
          </div>
        </div>
        {thread.length === 0 && (
          <div className="chat-day" style={{ marginTop: 30 }}>{role === 'admin' ? t('Send a message to Papa') : t('Ask anything about this entry')}</div>
        )}
        {thread.map((m, i) => {
          const day = dayOf(m.time, lang, t);
          const showDay = day !== lastDay;
          lastDay = day;
          const mine = m.from === me;
          const prev = thread[i - 1];
          const same = prev && prev.from === m.from && !showDay;
          const seen = mine && thread.slice(i + 1).some((x) => x.from !== me);
          const merged = { ...(m.reactions || {}), ...(rx[m.time] || {}) };
          const reactions = Object.values(merged).filter(Boolean);
          const dx = drag.i === i ? drag.dx : 0;
          return (
            <React.Fragment key={`${m.time}-${i}`}>
              {showDay && <div className="chat-day">{day}</div>}
              <div className={`msg ${mine ? 'me' : 'them'} ${same ? 'same' : ''}`} style={{ animationDelay: `${Math.min(i, 8) * 20}ms` }}>
                {dx > 0 && <span className="swipe-reply" style={{ opacity: Math.min(dx / 55, 1) }}><Reply size={16} /></span>}
                <div
                  className={`bubble ${pressed === i ? 'pressed' : ''} ${m.image ? 'has-img' : ''}`}
                  style={dx ? { transform: `translateX(${dx}px)`, transition: 'none' } : undefined}
                  onPointerDown={(e) => { startPress(i); dragDown(i, e); }}
                  onPointerMove={(e) => dragMove(i, e)}
                  onPointerUp={() => { endPress(); dragUp(i, m); onBubbleTap(i, m); }}
                  onPointerLeave={() => { endPress(); if (drag.i === i) dragUp(i, m); }}
                  onPointerCancel={() => { endPress(); dragStart.current = null; setDrag({ i: null, dx: 0 }); }}
                  onContextMenu={(e) => { e.preventDefault(); setSheet(i); }}
                >
                  {m.replyTo && (
                    <div className="reply-quote">
                      <b>{m.replyTo.from === me ? t('You') : (me === 'admin' ? t('Papa') : t('Son'))}</b>
                      <span>{m.replyTo.text}</span>
                    </div>
                  )}
                  {m.image && (
                    <img className="msg-img" src={m.image} alt={t('Photo')} loading="lazy"
                      onClick={(e) => { e.stopPropagation(); setViewer(m.image); }} />
                  )}
                  {m.text ? highlight(m.text, q) : null}
                  <span className="bubble-meta">
                    {timeOf(m.time)}
                    {mine && (seen ? <CheckCheck size={14} className="seen" aria-label={t('Seen')} /> : <Check size={14} aria-label={t('Sent')} />)}
                  </span>
                  {burst === i && <span className="heart-burst" aria-hidden="true">❤️</span>}
                </div>
                {reactions.length > 0 && (
                  <button className="reactions" onClick={() => setSheet(i)} aria-label={t('Reactions')}>
                    {reactions.join('')}{reactions.length > 1 && <small>{reactions.length}</small>}
                  </button>
                )}
              </div>
            </React.Fragment>
          );
        })}
      </div>

      <div className="quick-replies">
        {QUICK[me].map((qr) => <button key={qr} type="button" onClick={() => send(qr)}>{qr}</button>)}
      </div>
      {replyTo && (
        <div className="reply-bar">
          <Reply size={16} />
          <div><b>{replyTo.from === me ? t('You') : (me === 'admin' ? t('Papa') : t('Son'))}</b><span>{replyTo.text || '📷 ' + t('Photo')}</span></div>
          <button onClick={() => setReplyTo(null)} aria-label={t('Cancel')}><X size={16} /></button>
        </div>
      )}
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={pickImage} />
      <input ref={camRef} type="file" accept="image/*" capture="environment" hidden onChange={pickImage} />
      <div className="chat-compose">
        <button className="attach-btn" onClick={() => fileRef.current?.click()} aria-label={t('Send photo')}><ImagePlus size={20} /></button>
        <button className="attach-btn cam" onClick={() => camRef.current?.click()} aria-label={t('Camera')}><Camera size={20} /></button>
        <textarea
          ref={taRef}
          rows={1}
          value={text}
          placeholder={t('Type a message')}
          onChange={(e) => {
            setText(e.target.value);
            e.target.style.height = 'auto';
            e.target.style.height = `${Math.min(e.target.scrollHeight, 130)}px`;
          }}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
          aria-label={t('Type a message')}
        />
        <button className="send-btn" onClick={() => send()} disabled={!text.trim() || sending} aria-label={t('Send')}>
          <Send size={19} />
        </button>
      </div>

      {sheet !== null && thread[sheet] && (
        <div className="action-sheet-overlay" onClick={() => setSheet(null)}>
          <div className="action-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="emoji-row" role="group" aria-label={t('React')}>
              {EMOJIS.map((em, k) => (
                <button key={em} className={myReaction(thread[sheet]) === em ? 'on' : ''} style={{ '--k': k }}
                  onClick={() => { react(thread[sheet], em); setSheet(null); }}>{em}</button>
              ))}
            </div>
            {(() => {
              const m = thread[sheet];
              const merged = { ...(m.reactions || {}), ...(rx[m.time] || {}) };
              const who = Object.entries(merged).filter(([, v]) => v);
              return who.length > 0 && (
                <div className="as-who">{who.map(([r, v]) => <span key={r}>{v} {r === me ? t('You') : r === 'admin' ? t('Son') : t('Papa')}</span>)}</div>
              );
            })()}
            {thread[sheet].text && <div className="as-preview">{thread[sheet].text}</div>}
            <button onClick={() => { setReplyTo(thread[sheet]); setSheet(null); setTimeout(() => taRef.current?.focus(), 50); }}>
              <Reply size={18} /> {t('Reply')}
            </button>
            {thread[sheet].text && (
              <button onClick={() => {
                navigator.clipboard?.writeText(thread[sheet].text || '').then(() => toast(t('Copied')), () => {});
                setSheet(null);
              }}>
                <Copy size={18} /> {t('Copy text')}
              </button>
            )}
            <button onClick={() => setSheet(null)} style={{ color: 'var(--t3)' }}>
              <Clock size={18} /> {prettyDate(toKey(new Date(thread[sheet].time)), lang)} · {timeOf(thread[sheet].time)}
            </button>
          </div>
        </div>
      )}

      {pending && (
        <div className="img-send" role="dialog" aria-label={t('Send photo')}>
          <div className="img-send-top">
            <button className="back" onClick={() => setPending(null)} aria-label={t('Cancel')}><X size={20} /></button>
            <b>{t('Send photo')}</b>
          </div>
          <div className="img-send-pic"><img src={pending.data} alt="" /></div>
          <div className="chat-compose">
            <textarea rows={1} value={pending.caption} placeholder={t('Add a caption…')}
              onChange={(e) => setPending((p) => ({ ...p, caption: e.target.value }))} aria-label={t('Add a caption…')} />
            <button className="send-btn" onClick={() => send(pending.caption, pending.data)} disabled={sending} aria-label={t('Send')}>
              {sending ? <span className="spin" /> : <Send size={19} />}
            </button>
          </div>
        </div>
      )}

      {viewer && (
        <div className="img-viewer" onClick={() => setViewer(null)} role="dialog" aria-label={t('Photo')}>
          <button className="back" aria-label={t('Close')}><X size={22} /></button>
          <img src={viewer} alt="" />
        </div>
      )}
    </div>,
    document.body
  );
}
