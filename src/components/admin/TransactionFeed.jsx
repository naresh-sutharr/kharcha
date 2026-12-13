import React, { useMemo, useState } from 'react';
import { useBackHandler } from '../../utils/backStack';
import { Search, X, SlidersHorizontal, List, CalendarDays, Plus, ListFilter } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useLang } from '../../context/LanguageContext';
import TransactionCard from '../shared/TransactionCard';
import ReceiptModal from '../shared/ReceiptModal';
import AddEntryDrawer from './AddEntryDrawer';
import CalendarView from '../shared/CalendarView';
import ChatThread from '../shared/ChatThread';
import { EmptyState, Segmented, Stepper, Skeleton } from '../shared/ui';
import { useChatUnread } from '../shared/useChatUnread';
import { toast } from '../shared/toast';
import RentScreen from './RentScreen';
import MonthStrip from '../shared/MonthStrip';
import { useViewMonth, useMonthList, setViewMonth } from '../../utils/viewMonth';
import { todayKey, toKey, addDays, inr, prettyDate, periodRange, sumStats } from '../../utils/finance';

const DATE_PRESETS = [['all', 'All time'], ['this', 'This month'], ['last', 'Last month'], ['3m', 'Last 3 months'], ['year', 'This year'], ['custom', 'Custom']];
const SORTS = [['new', 'Newest'], ['old', 'Oldest'], ['high', 'Highest amount'], ['low', 'Lowest amount']];

function presetRange(p, custom) {
  const today = todayKey();
  const d = new Date();
  if (p === 'this') return periodRange('month', today);
  if (p === 'last') return periodRange('month', toKey(new Date(d.getFullYear(), d.getMonth() - 1, 1)));
  if (p === '3m') return { from: toKey(new Date(d.getFullYear(), d.getMonth() - 2, 1)), to: today };
  if (p === 'year') return periodRange('year', today);
  if (p === 'custom') return { from: custom.from || '0000-01-01', to: custom.to || '9999-12-31' };
  return null;
}

/* ════════════════════ PAPA — HISAB (any month via the month strip, entries only — no totals) ════════════════════ */
function PapaRecords() {
  const { transactions, getMonthTransactions, queries, loading } = useData();
  const { t, lang } = useLang();
  const unread = useChatUnread('viewer');
  const [type, setType] = useState('all');
  const [view, setView] = useState('list');
  const [day, setDay] = useState(null);
  const [selectedTx, setSelectedTx] = useState(null);
  const [askTx, setAskTx] = useState(null);
  const ym = useViewMonth();
  const months = useMonthList(transactions);
  const monthTxs = getMonthTransactions(ym.y, ym.m).filter(x => x.type !== 'fixed');
  const list = monthTxs.filter(x => (type === 'all' || x.type === type) && (!day || x.date === day));
  const groups = groupByDay(list);

  return (
    <div className="page papa ghar">
      <div className="wrap ghar-wrap">
        <header className="ph">
          <div>
            <p className="ph-kicker">{new Date(ym.y, ym.m, 1).toLocaleString(lang === 'hi' ? 'hi-IN' : 'en-IN', { month: 'long', year: 'numeric' })}</p>
            <h1 className="ph-title">{t('Hisab')}</h1>
          </div>
          <Segmented size="md" value={view} onChange={(v) => { setView(v); setDay(null); }} ariaLabel="View"
            options={[['list', <List key="l" size={16} />], ['cal', <CalendarDays key="c" size={16} />]]} />
        </header>
        <MonthStrip months={months} value={ym} onChange={(v) => { setViewMonth(v); setDay(null); }} lang={lang} ariaLabel={t('Month')} />
        <div style={{ marginTop: 10 }} />
        <Segmented size="lg" value={type} onChange={setType} ariaLabel="Type"
          options={[['all', t('All')], ['credit', t('Mila')], ['debit', t('Kharch')]]} />
        {view === 'cal' && (
          <div style={{ marginTop: 12 }}>
            <CalendarView year={ym.y} month={ym.m} txs={monthTxs.filter(x => type === 'all' || x.type === type)} selected={day} onSelect={setDay} showAmounts={false} />
          </div>
        )}
        {loading ? <Skeleton h={220} r={20} style={{ marginTop: 14 }} /> : groups.length === 0 ? (
          <div className="ghar-list" style={{ marginTop: 14 }}><EmptyState title={t('No entries')} /></div>
        ) : groups.map(([d, items], gi) => (
          <div key={`${ym.y}-${ym.m}-${d}`} className="reveal" style={{ '--i': Math.min(gi, 6) }}>
            <div className="day-head"><span>{dayTitle(d, lang, t)}</span></div>
            <div className="ghar-list">
              {items.map(tx => (
                <TransactionCard key={tx.id} tx={tx} showDate={false} queries={queries[tx.id] || []} unreadCount={unread.byTx[tx.id] || 0}
                  onTap={setSelectedTx} onFlag={setAskTx} isViewer={true} />
              ))}
            </div>
          </div>
        ))}
      </div>
      {selectedTx && <ReceiptModal tx={selectedTx} onClose={() => setSelectedTx(null)} onMessage={setAskTx} messageLabel={t('Ask a question')} />}
      {askTx && <ChatThread tx={askTx} role="viewer" onClose={() => setAskTx(null)} />}
    </div>
  );
}

function groupByDay(list) {
  const map = new Map();
  for (const tx of list) {
    if (!map.has(tx.date)) map.set(tx.date, []);
    map.get(tx.date).push(tx);
  }
  return [...map.entries()];
}
function dayTitle(d, lang, t) {
  const today = todayKey();
  if (d === today) return t('Today');
  if (d === addDays(today, -1)) return t('Yesterday');
  return prettyDate(d, lang, { weekday: 'short', day: 'numeric', month: 'short' });
}

/* ════════════════════ ADMIN — RECORDS ════════════════════ */
function AdminRecords() {
  const { transactions, queries, loading, deleteTransaction, CATEGORIES } = useData();
  const { t, lang } = useLang();
  const unread = useChatUnread('admin');
  const [q, setQ] = useState('');
  const [type, setType] = useState('all');
  const [cats, setCats] = useState([]);
  const [preset, setPreset] = useState('all');
  const [custom, setCustom] = useState({ from: '', to: '' });
  const [amt, setAmt] = useState({ min: '', max: '' });
  const [sort, setSort] = useState('new');
  const [sheet, setSheet] = useState(false);
  const [view, setView] = useState('list');
  const now = new Date();
  const [cal, setCal] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [day, setDay] = useState(null);
  const [selectedTx, setSelectedTx] = useState(null);
  const [editTx, setEditTx] = useState(null);
  const [drawer, setDrawer] = useState(false);
  const [chatTx, setChatTx] = useState(null);
  useBackHandler(sheet, () => setSheet(false));

  const catLabel = (id) => (CATEGORIES.find(c => c.id === id) || { label: id }).label;

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const num = needle.replace(/[₹,\s]/g, '');
    const isNum = num !== '' && !isNaN(Number(num));
    const range = presetRange(preset, custom);
    const min = amt.min === '' ? null : Number(amt.min);
    const max = amt.max === '' ? null : Number(amt.max);
    let out = transactions.filter(x => {
      if (x.type === 'fixed') return false;                       // Rent/Fees have their own tab (as before)
      if (type !== 'all' && x.type !== type) return false;
      if (cats.length && !cats.includes(x.category)) return false;
      if (range && (x.date < range.from || x.date > range.to)) return false;
      if (min !== null && x.amount < min) return false;
      if (max !== null && x.amount > max) return false;
      if (needle) {
        const hay = [x.note, x.note_hi, catLabel(x.category), t(catLabel(x.category)), x.date, prettyDate(x.date, 'en'), x.type === 'credit' ? 'received credit' : 'expense debit']
          .join(' ').toLowerCase();
        const amtHit = isNum && (String(x.amount) === num || String(x.amount).includes(num));
        if (!hay.includes(needle) && !amtHit) return false;
      }
      return true;
    });
    if (sort === 'old') out = [...out].sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
    else if (sort === 'high') out = [...out].sort((a, b) => b.amount - a.amount);
    else if (sort === 'low') out = [...out].sort((a, b) => a.amount - b.amount);
    else out = [...out].sort((a, b) => (b.date + (b.time || '')).localeCompare(a.date + (a.time || '')));
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [transactions, q, type, cats, preset, custom, amt, sort, lang]);

  const calTxs = useMemo(() => {
    const prefix = `${cal.y}-${String(cal.m + 1).padStart(2, '0')}`;
    return filtered.filter(x => x.date.startsWith(prefix));
  }, [filtered, cal]);
  const shown = view === 'cal' ? calTxs.filter(x => !day || x.date === day) : filtered;
  const totals = sumStats(shown);
  const groups = sort === 'new' || sort === 'old' ? groupByDay(shown) : [['__flat', shown]];

  const activeCount = (type !== 'all') + (cats.length > 0) + (preset !== 'all') + (amt.min !== '' || amt.max !== '') + (sort !== 'new');
  const reset = () => { setType('all'); setCats([]); setPreset('all'); setCustom({ from: '', to: '' }); setAmt({ min: '', max: '' }); setSort('new'); };
  const chips = [];
  if (type !== 'all') chips.push([type === 'credit' ? t('Received') : t('Expense'), () => setType('all')]);
  cats.forEach(c => chips.push([t(catLabel(c)), () => setCats(cs => cs.filter(x => x !== c))]));
  if (preset !== 'all') chips.push([preset === 'custom' ? `${custom.from || '…'} → ${custom.to || '…'}` : t(DATE_PRESETS.find(p => p[0] === preset)[1]), () => setPreset('all')]);
  if (amt.min !== '' || amt.max !== '') chips.push([`₹${amt.min || 0} – ${amt.max ? `₹${amt.max}` : '∞'}`, () => setAmt({ min: '', max: '' })]);
  if (sort !== 'new') chips.push([t(SORTS.find(s => s[0] === sort)[1]), () => setSort('new')]);

  const calLabel = new Date(cal.y, cal.m).toLocaleString(lang === 'hi' ? 'hi-IN' : 'en-IN', { month: 'long', year: 'numeric' });

  return (
    <>
      <div className="page">
        <div className="wrap" style={{ maxWidth: 900 }}>
          <header className="ph">
            <div>
              <p className="ph-kicker">{transactions.filter(x => x.type !== 'fixed').length} {t('entries saved')}</p>
              <h1 className="ph-title">{t('Records')}</h1>
            </div>
            <Segmented value={view} onChange={(v) => { setView(v); setDay(null); }} ariaLabel="View"
              options={[['list', <List key="l" size={16} />], ['cal', <CalendarDays key="c" size={16} />]]} />
          </header>

          <div className="sticky-tools">
            <div className="search-row">
              <div className="search-box">
                <Search size={17} />
                <input className="input" value={q} onChange={e => setQ(e.target.value)} placeholder={t('Search note, amount, category, date…')} aria-label={t('Search')} />
                {q && <button className="search-clear" onClick={() => setQ('')} aria-label="Clear"><X size={14} /></button>}
              </div>
              <button className={`filter-btn ${activeCount ? 'on' : ''}`} onClick={() => setSheet(true)} aria-label={t('Filters')}>
                <SlidersHorizontal size={18} />
                {activeCount > 0 && <span className="badge">{activeCount}</span>}
              </button>
            </div>
            {chips.length > 0 && (
              <div className="active-filters">
                {chips.map(([label, clear], i) => <button key={i} className="af-chip" onClick={clear}>{label} <X size={12} /></button>)}
                <button className="af-chip" style={{ background: 'none', color: 'var(--t3)' }} onClick={reset}>{t('Clear all')}</button>
              </div>
            )}
            <div className="records-sum">
              <div><small>{t('In')}</small><b>{inr(totals.received)}</b></div>
              <div><small>{t('Out')}</small><b>{inr(totals.spent)}</b></div>
              <div><small>{shown.length} {t('entries')}</small><b style={{ color: totals.balance < 0 ? '#f4b4a1' : '#a6e0c3' }}>{inr(totals.balance, { sign: true })}</b></div>
            </div>
          </div>

          {view === 'cal' && (
            <div style={{ marginTop: 4 }}>
              <Stepper label={calLabel}
                onPrev={() => { setDay(null); setCal(c => c.m === 0 ? { y: c.y - 1, m: 11 } : { ...c, m: c.m - 1 }); }}
                onNext={() => { setDay(null); setCal(c => c.m === 11 ? { y: c.y + 1, m: 0 } : { ...c, m: c.m + 1 }); }}
                nextDisabled={cal.y === now.getFullYear() && cal.m === now.getMonth()} />
              <div style={{ marginTop: 10 }}>
                <CalendarView year={cal.y} month={cal.m} txs={calTxs} selected={day} onSelect={setDay} />
              </div>
              {day && <p style={{ fontSize: 12.5, color: 'var(--t3)', margin: '10px 4px 0', fontWeight: 600 }}>{prettyDate(day, lang, { weekday: 'long', day: 'numeric', month: 'long' })}</p>}
            </div>
          )}

          {loading ? <Skeleton h={260} r={20} style={{ marginTop: 14 }} /> : shown.length === 0 ? (
            <div className="day-card" style={{ marginTop: 14 }}>
              <EmptyState icon={ListFilter} title={t('No matching entries')} text={t('Try another search or clear filters')}
                action={activeCount || q ? <button className="btn btn-ghost btn-sm" onClick={() => { reset(); setQ(''); }}>{t('Clear all')}</button> : null} />
            </div>
          ) : groups.map(([d, items], gi) => {
            const dayTotal = sumStats(items);
            return (
              <div key={d} className="reveal" style={{ '--i': Math.min(gi, 6) }}>
                {d !== '__flat' ? (
                  <div className="day-head">
                    <span>{dayTitle(d, lang, t)}</span>
                    <span>{dayTotal.spent ? `−${inr(dayTotal.spent)}` : ''}{dayTotal.received ? ` +${inr(dayTotal.received)}` : ''}</span>
                  </div>
                ) : <div style={{ height: 12 }} />}
                <div className="day-card">
                  {items.map(tx => (
                    <TransactionCard key={tx.id} tx={tx} showDate={d === '__flat'} queries={queries[tx.id] || []} unreadCount={unread.byTx[tx.id] || 0} onTap={setSelectedTx} isViewer={false} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <button className="fab" onClick={() => { setEditTx(null); setDrawer(true); }} aria-label={t('Add entry')}><Plus size={26} /></button>

      {sheet && (
        <div className="overlay" onClick={() => setSheet(false)}>
          <div className="drawer" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={t('Filters')}>
            <div className="drawer-handle" />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 className="drawer-title">{t('Filters')}</h2>
              <button className="link-btn" onClick={reset}>{t('Reset')}</button>
            </div>
            <div className="sheet-section">
              <h4>{t('Type')}</h4>
              <Segmented value={type} onChange={setType} options={[['all', t('All')], ['credit', t('Received')], ['debit', t('Expense')]]} />
            </div>
            <div className="sheet-section">
              <h4>{t('Category')}</h4>
              <div className="wrap-chips">
                {CATEGORIES.map(c => (
                  <button key={c.id} className={`chip ${cats.includes(c.id) ? 'active' : ''}`}
                    onClick={() => setCats(cs => cs.includes(c.id) ? cs.filter(x => x !== c.id) : [...cs, c.id])}>
                    {c.emoji} {t(c.label)}
                  </button>
                ))}
              </div>
            </div>
            <div className="sheet-section">
              <h4>{t('Date')}</h4>
              <div className="wrap-chips">
                {DATE_PRESETS.map(([v, l]) => <button key={v} className={`chip ${preset === v ? 'active' : ''}`} onClick={() => setPreset(v)}>{t(l)}</button>)}
              </div>
              {preset === 'custom' && (
                <div className="two-col" style={{ marginTop: 10 }}>
                  <div className="input-group"><label>{t('From')}</label><input type="date" className="input" value={custom.from} onChange={e => setCustom(c => ({ ...c, from: e.target.value }))} /></div>
                  <div className="input-group"><label>{t('To')}</label><input type="date" className="input" value={custom.to} onChange={e => setCustom(c => ({ ...c, to: e.target.value }))} /></div>
                </div>
              )}
            </div>
            <div className="sheet-section">
              <h4>{t('Amount (₹)')}</h4>
              <div className="two-col">
                <input className="input" inputMode="numeric" type="number" placeholder={t('Min')} value={amt.min} onChange={e => setAmt(a => ({ ...a, min: e.target.value }))} />
                <input className="input" inputMode="numeric" type="number" placeholder={t('Max')} value={amt.max} onChange={e => setAmt(a => ({ ...a, max: e.target.value }))} />
              </div>
            </div>
            <div className="sheet-section">
              <h4>{t('Sort by')}</h4>
              <div className="wrap-chips">
                {SORTS.map(([v, l]) => <button key={v} className={`chip ${sort === v ? 'active' : ''}`} onClick={() => setSort(v)}>{t(l)}</button>)}
              </div>
            </div>
            <button className="btn btn-primary btn-full" style={{ height: 50 }} onClick={() => setSheet(false)}>
              {t('Show')} {filtered.length} {t('entries')}
            </button>
          </div>
        </div>
      )}

      {selectedTx && (
        <ReceiptModal tx={selectedTx} onClose={() => setSelectedTx(null)}
          onEdit={(tx) => { setEditTx(tx); setDrawer(true); }}
          onDelete={(tx) => { deleteTransaction(tx.id); toast(t('Entry deleted')); }}
          onMessage={setChatTx} messageLabel={t('Message Papa')} />
      )}
      {drawer && <AddEntryDrawer editTx={editTx} defaultType="debit" onClose={() => { setDrawer(false); setEditTx(null); }} />}
      {chatTx && <ChatThread tx={chatTx} role="admin" onClose={() => setChatTx(null)} />}
    </>
  );
}

/* ════════════════════ ENTRY ════════════════════ */

export default function TransactionFeed({ isViewer = false, isFixedOnly = false }) {
  if (isFixedOnly) return <RentScreen isViewer={isViewer} />;
  return isViewer ? <PapaRecords /> : <AdminRecords />;
}
