import React, { useMemo, useState } from 'react';
import { MessageCircle, Search, X } from 'lucide-react';
import { useLang } from '../../context/LanguageContext';
import { CATEGORIES } from '../../context/DataContext';
const catName = (id) => (CATEGORIES.find(c => c.id === id) || { label: id || 'Misc' }).label;
import { CatIcon, EmptyState, Segmented } from './ui';
import ChatThread from './ChatThread';
import { useChatUnread } from './useChatUnread';

function shortTime(iso, lang) {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  return d.toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short' });
}

/** Conversation list (one conversation per transaction) + full-screen thread. */
export default function ChatHub({ role }) {
  const { t, lang } = useLang();
  const { byTx, convs } = useChatUnread(role);
  const [open, setOpen] = useState(null);
  const [q, setQ] = useState('');
  const [tab, setTab] = useState('all');
  const me = role === 'admin' ? 'admin' : 'viewer';
  const isPapa = role !== 'admin';

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return convs.filter(({ tx, thread, last }) => {
      if (tab === 'unread' && !byTx[tx.id]) return false;
      if (tab === 'waiting' && (!last || last.from === me)) return false;
      if (!needle) return true;
      return (tx.note || '').toLowerCase().includes(needle)
        || (tx.note_hi || '').toLowerCase().includes(needle)
        || String(tx.amount).includes(needle)
        || thread.some((m) => (m.text || '').toLowerCase().includes(needle));
    });
  }, [convs, q, tab, byTx, me]);

  const openTx = open ? convs.find((c) => c.tx.id === open)?.tx : null;

  return (
    <div className={`page ${isPapa ? 'papa ghar' : ''}`}>
      <div className="wrap" style={{ maxWidth: 760 }}>
        <header className="ph">
          <div>
            <p className="ph-kicker">{isPapa ? t('Your questions & replies') : t("Papa's questions")}</p>
            <h1 className="ph-title">{isPapa ? t('Sawal') : t('Chats')}</h1>
          </div>
        </header>

        <div className="sticky-tools">
          <div className="search-box">
            <Search size={17} />
            <input className="input" style={{ height: 46, borderRadius: 14 }} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Search chats & messages')} aria-label={t('Search chats & messages')} />
            {q && <button className="search-clear" onClick={() => setQ('')} aria-label="Clear"><X size={14} /></button>}
          </div>
          {!isPapa && (
            <div style={{ marginTop: 10 }}>
              <Segmented value={tab} onChange={setTab} ariaLabel="Filter chats"
                options={[['all', t('All')], ['unread', `${t('Unread')}${Object.keys(byTx).length ? ` (${Object.keys(byTx).length})` : ''}`], ['waiting', t('Needs reply')]]} />
            </div>
          )}
        </div>

        {list.length === 0 ? (
          <div className="chat-list">
            <EmptyState icon={MessageCircle}
              title={q ? t('No matching chats') : t('No chats yet')}
              text={q ? t('Try another word or amount') : isPapa ? t('Tap “Ask” on any entry to ask a question') : t('When Papa asks about an entry, it shows up here')} />
          </div>
        ) : (
          <div className="chat-list">
            {list.map(({ tx, last }, i) => {
              const unread = byTx[tx.id] || 0;
              const note = lang === 'hi' && tx.note_hi ? tx.note_hi : tx.note;
              const title = tx.type === 'credit' ? t(role === 'viewer' ? 'Money you sent' : 'Received from Papa') : (note || t(catName(tx.category)));
              const prefix = last?.from === me ? `${t('You')}: ` : '';
              return (
                <button key={tx.id} className="conv reveal" style={{ '--i': i }} onClick={() => setOpen(tx.id)}>
                  <span className="conv-avatar">
                    <CatIcon category={tx.category} type={tx.type} size={48} />
                    {unread > 0 && <span className="online" />}
                  </span>
                  <span className="conv-body">
                    <span className="conv-top">
                      <span className="conv-title">{title}</span>
                      <span className={`conv-time ${unread ? 'unread' : ''}`}>{shortTime(last?.time, lang)}</span>
                    </span>
                    <span className="conv-bottom">
                      <span className={`conv-preview ${unread ? 'unread' : ''}`}>{prefix}{last?.text || (last?.image ? `📷 ${t('Photo')}` : '')}</span>
                      {unread > 0 ? <span className="unread-badge">{unread}</span>
                        : !isPapa && last?.from !== me ? <span className="status-chip due">{t('Reply')}</span> : null}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        )}
        <p style={{ fontSize: 11.5, color: 'var(--t4)', textAlign: 'center', margin: '14px 8px 0' }}>
          {t('Unread dots clear when you open a chat on this phone.')}
        </p>
      </div>

      {openTx && <ChatThread tx={openTx} role={role} onClose={() => setOpen(null)} />}
    </div>
  );
}
