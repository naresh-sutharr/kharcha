import React, { useMemo, useState } from 'react';
import { Plus, House, CalendarClock } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useLang } from '../../context/LanguageContext';
import TransactionCard from '../shared/TransactionCard';
import ReceiptModal from '../shared/ReceiptModal';
import AddEntryDrawer from './AddEntryDrawer';
import ChatThread from '../shared/ChatThread';
import { EmptyState, Stepper, Money, Skeleton } from '../shared/ui';
import { useChatUnread } from '../shared/useChatUnread';
import { HouseArt } from '../shared/art';
import { toast } from '../shared/toast';
import { recurringPayments, inr, prettyDate, MONTHS_SHORT, MONTHS_SHORT_HI } from '../../utils/finance';

/** Rent & fees ("fixed" entries). Admin: any month + history. Papa: this month + every earlier month (read-only, no totals) — like the original app. */
export default function RentScreen({ isViewer }) {
  const { transactions, queries, loading, getMonthTransactions, getStats, deleteTransaction, CATEGORIES } = useData();
  const { t, lang } = useLang();
  const role = isViewer ? 'viewer' : 'admin';
  const unread = useChatUnread(role);
  const now = new Date();
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [selectedTx, setSelectedTx] = useState(null);
  const [editTx, setEditTx] = useState(null);
  const [drawer, setDrawer] = useState(false);
  const [chatTx, setChatTx] = useState(null);

  const y = isViewer ? now.getFullYear() : ym.y;
  const m = isViewer ? now.getMonth() : ym.m;
  const monthFixed = getMonthTransactions(y, m).filter(x => x.type === 'fixed');
  const paid = getStats(monthFixed).fixed;
  const reminders = useMemo(() => recurringPayments(transactions, y, m), [transactions, y, m]);
  const catLabel = (id) => t((CATEGORIES.find(c => c.id === id) || { label: id }).label);
  const mShort = (lang === 'hi' ? MONTHS_SHORT_HI : MONTHS_SHORT)[m];
  const monthLabel = new Date(y, m).toLocaleString(lang === 'hi' ? 'hi-IN' : 'en-IN', { month: 'long', year: 'numeric' });

  // Admin history by month (older months)
  const history = useMemo(() => {
    const map = new Map();
    for (const x of transactions) {
      if (x.type !== 'fixed') continue;
      const k = x.date.slice(0, 7);
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(x);
    }
    return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [transactions]);

  return (
    <>
      <div className={`page ${isViewer ? 'papa ghar' : ''}`}>
        <div className={`wrap ${isViewer ? 'ghar-wrap' : ''}`} style={{ maxWidth: isViewer ? undefined : 820 }}>
          <header className="ph">
            <div>
              <p className="ph-kicker">{isViewer ? monthLabel : t('Fixed payments')}</p>
              <h1 className="ph-title">{isViewer ? t('Kiraya/Fees') : t('Rent & Fees')}</h1>
            </div>
            <HouseArt className="ph-art" />
          </header>

          {!isViewer && (
            <>
              <Stepper label={monthLabel}
                onPrev={() => setYm(c => c.m === 0 ? { y: c.y - 1, m: 11 } : { ...c, m: c.m - 1 })}
                onNext={() => setYm(c => c.m === 11 ? { y: c.y + 1, m: 0 } : { ...c, m: c.m + 1 })}
                nextDisabled={ym.y === now.getFullYear() && ym.m === now.getMonth()} />
              <div className="rent-hero reveal" style={{ marginTop: 12 }}>
                <div className="rh-row">
                  <div>
                    <small>{t('Paid this month')}</small>
                    {loading ? <Skeleton h={34} w={140} style={{ background: 'rgba(255,255,255,.12)', marginTop: 6 }} /> : <Money value={paid} className="rent-amt" />}
                  </div>
                  <span style={{ width: 52, height: 52, borderRadius: 16, background: 'rgba(255,255,255,.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gold-2)' }}><House size={24} /></span>
                </div>
                <small>{monthFixed.length} {t('payments')} · {t('kept separate from the monthly balance')}</small>
              </div>
            </>
          )}

          {/* Reminders */}
          {reminders.length > 0 && (
            <div className="card card-pad reveal" style={{ marginTop: 14, '--i': 1 }}>
              <div className="card-head" style={{ marginBottom: 4 }}>
                <div className="card-title"><CalendarClock size={16} style={{ verticalAlign: -3, marginRight: 6, color: 'var(--fixed)' }} />{t('Monthly payments')}</div>
              </div>
              <div className="rem-list">
                {reminders.map(r => (
                  <div className="rem" key={r.amount}>
                    <span className="rem-date"><b>{r.day}</b><small>{mShort}</small></span>
                    <div className="rem-info">
                      <div className="rem-title">{catLabel(r.category)} · {inr(r.amount)}</div>
                      <div className="rem-sub">{r.status === 'paid' ? `${t('Paid on')} ${prettyDate(r.paidTx.date, lang, { day: 'numeric', month: 'short' })}` : `${t('Usually paid around the')} ${r.day}`}</div>
                    </div>
                    <span className={`status-chip ${r.status}`}>{t(r.status === 'paid' ? 'Paid' : r.status === 'late' ? 'Overdue' : 'Due')}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="section-header" style={{ marginTop: 18 }}>
            <span className="section-title">{isViewer ? t('This month') : monthLabel}</span>
          </div>
          <div className={isViewer ? 'ghar-list' : 'day-card'}>
            {loading ? <div style={{ padding: 16 }}><Skeleton h={40} /></div> : monthFixed.length === 0 ? (
              <EmptyState icon={House} title={t('No rent or fees recorded this month')} />
            ) : monthFixed.map(tx => (
              <TransactionCard key={tx.id} tx={tx} queries={queries[tx.id] || []} unreadCount={unread.byTx[tx.id] || 0}
                onTap={setSelectedTx} onFlag={isViewer ? setChatTx : undefined} isViewer={isViewer} />
            ))}
          </div>

          {history.filter(([k]) => k !== `${y}-${String(m + 1).padStart(2, '0')}`).length > 0 && (
            <>
              <div className="section-header" style={{ marginTop: 22 }}><span className="section-title">{t('History')}</span></div>
              {history.filter(([k]) => k !== `${y}-${String(m + 1).padStart(2, '0')}`).map(([k, items]) => {
                const [hy, hm] = k.split('-').map(Number);
                return (
                  <div key={k}>
                    <div className="day-head">
                      <span>{new Date(hy, hm - 1).toLocaleString(lang === 'hi' ? 'hi-IN' : 'en-IN', { month: 'long', year: 'numeric' })}</span>
                      {!isViewer && <span>{inr(items.reduce((s, x) => s + x.amount, 0))}</span>}
                    </div>
                    <div className={isViewer ? 'ghar-list' : 'day-card'}>
                      {items.map(tx => <TransactionCard key={tx.id} tx={tx} queries={queries[tx.id] || []} unreadCount={unread.byTx[tx.id] || 0}
                        onTap={setSelectedTx} onFlag={isViewer ? setChatTx : undefined} isViewer={isViewer} />)}
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </div>
      </div>

      {!isViewer && <button className="fab" onClick={() => { setEditTx(null); setDrawer(true); }} aria-label={t('Add rent or fee')}><Plus size={26} /></button>}

      {selectedTx && (isViewer
        ? <ReceiptModal tx={selectedTx} onClose={() => setSelectedTx(null)} onMessage={setChatTx} messageLabel={t('Ask a question')} />
        : <ReceiptModal tx={selectedTx} onClose={() => setSelectedTx(null)}
            onEdit={(tx) => { setEditTx(tx); setDrawer(true); }}
            onDelete={(tx) => { deleteTransaction(tx.id); toast(t('Entry deleted')); }}
            onMessage={setChatTx} messageLabel={t('Message Papa')} />)}
      {drawer && <AddEntryDrawer editTx={editTx} defaultType="fixed" onClose={() => { setDrawer(false); setEditTx(null); }} />}
      {chatTx && <ChatThread tx={chatTx} role={role} onClose={() => setChatTx(null)} />}
    </>
  );
}
