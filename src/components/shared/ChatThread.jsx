import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Search, Send, Copy, Check, CheckCheck, X, Clock } from 'lucide-react';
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
 * Full-screen conversation about one transaction.
 * Uses the existing queries/{txId}.thread data ({ from, text, time }) — no schema change.
 */
export default function ChatThread({ tx, role, onClose }) {
  const { queries, addQuery } = useData();
  const { t, lang } = useLang();
  const me = role === 'admin' ? 'admin' : 'viewer';
  const thread = useMemo(() => [...(queries[tx.id] || [])].sort((a, b) => (a.time || '').localeCompare(b.time || '')), [queries, tx.id]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [searchOn, setSearchOn] = useState(false);
  const [q, setQ] = useState('');
  const [sheet, setSheet] = useState(null);
  const [pressed, setPressed] = useState(null);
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
    const onKey = (e) => { if (e.key === 'Escape') (sheet ? setSheet(null) : onClose()); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, sheet]);

  // Search: jump to first match.
  useEffect(() => {
    if (!q) return;
    const el = bodyRef.current?.querySelector('mark');
    el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [q]);

  async function send(msgText) {
    const body = (msgText ?? text).trim();
    if (!body || sending) return;
    setSending(true);
    setText('');
    if (taRef.current) taRef.current.style.height = '';
    try {
      await addQuery(tx.id, me, body);
      notifyChatMessage(me, body, tx.note || t(catName(tx.category)));
    } catch (err) {
      console.error(err);
      setText(body);
      toast(t('Message not sent'), { type: 'error', sub: t('Check your internet and try again') });
    } finally {
      setSending(false);
    }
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
    <div className="chat-screen" role="dialog" aria-modal="true" aria-label={title}>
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
          const reactions = m.reactions ? Object.values(m.reactions).filter(Boolean) : [];
          return (
            <React.Fragment key={`${m.time}-${i}`}>
              {showDay && <div className="chat-day">{day}</div>}
              <div className={`msg ${mine ? 'me' : 'them'} ${same ? 'same' : ''}`} style={{ animationDelay: `${Math.min(i, 8) * 20}ms` }}>
                <div
                  className={`bubble ${pressed === i ? 'pressed' : ''}`}
                  onPointerDown={() => startPress(i)}
                  onPointerUp={endPress}
                  onPointerLeave={endPress}
                  onPointerCancel={endPress}
                  onContextMenu={(e) => { e.preventDefault(); setSheet(i); }}
                >
                  {highlight(m.text || '', q)}
                  <span className="bubble-meta">
                    {timeOf(m.time)}
                    {mine && (seen ? <CheckCheck size={14} className="seen" aria-label={t('Seen')} /> : <Check size={14} aria-label={t('Sent')} />)}
                  </span>
                </div>
                {reactions.length > 0 && <div className="reactions">{reactions.join(' ')}</div>}
              </div>
            </React.Fragment>
          );
        })}
      </div>

      <div className="quick-replies">
        {QUICK[me].map((qr) => <button key={qr} type="button" onClick={() => send(qr)}>{qr}</button>)}
      </div>
      <div className="chat-compose">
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
            <div className="as-preview">{thread[sheet].text}</div>
            <button onClick={() => {
              navigator.clipboard?.writeText(thread[sheet].text || '').then(() => toast(t('Copied')), () => {});
              setSheet(null);
            }}>
              <Copy size={18} /> {t('Copy text')}
            </button>
            <button onClick={() => setSheet(null)} style={{ color: 'var(--t3)' }}>
              <Clock size={18} /> {prettyDate(toKey(new Date(thread[sheet].time)), lang)} · {timeOf(thread[sheet].time)}
            </button>
            {role === 'admin' && (
              <div className="as-note">{t('Reply, edit, delete and reactions need a small chat-data change. Waiting for your approval.')}</div>
            )}
          </div>
        </div>
      )}
    </div>,
    document.body
  );
}
