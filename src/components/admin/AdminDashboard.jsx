import React, { useMemo, useState } from 'react';
import {
  Bell, Settings as Gear, ArrowDownLeft, ArrowUpRight, House, FileText, Plus, ChevronRight,
  TrendingDown, TrendingUp, Trophy, CalendarClock, Sparkles, AlertTriangle, PiggyBank, MessageCircle,
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useLang } from '../../context/LanguageContext';
import AddEntryDrawer from './AddEntryDrawer';
import ReceiptModal from '../shared/ReceiptModal';
import TransactionCard from '../shared/TransactionCard';
import ChatThread from '../shared/ChatThread';
import { Money, EmptyState, Skeleton, CHART_TONES } from '../shared/ui';
import { BarChart, Donut, ShareBars } from '../shared/charts';
import { useChatUnread } from '../shared/useChatUnread';
import { MoneyFX, FaceAvatar } from '../shared/fx';
import {
  periodRange, previousRange, periodInsights, rangeSeries, recurringPayments, monthlySeries,
  toKey, inr, prettyDate, MONTHS_SHORT, MONTHS_SHORT_HI,
} from '../../utils/finance';

function Ring({ pct, size = 86, stroke = 9, color = 'var(--gold)', children }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(100, pct));
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="ring-track" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} stroke={color} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c - (p / 100) * c} className="ring-fill" />
      </svg>
      <div className="ring-center">{children}</div>
    </div>
  );
}

export default function AdminDashboard({ onTabChange }) {
  const { transactions, queries, loading, getMonthTransactions, getStats, getCarryOverBalance, deleteTransaction, CATEGORIES } = useData();
  const { t, lang } = useLang();
  const unread = useChatUnread('admin');

  const now = new Date();
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [selectedTx, setSelectedTx] = useState(null);
  const [editTx, setEditTx] = useState(null);
  const [drawer, setDrawer] = useState(null); // null | { type }
  const [chatTx, setChatTx] = useState(null);

  // Month pills: last 12 months up to now
  const months = useMemo(() => Array.from({ length: 12 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1);
    return { y: d.getFullYear(), m: d.getMonth() };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), []);

  // ── Current-month figures (existing getStats rules) ──
  const monthTxs = getMonthTransactions(ym.y, ym.m);
  const stats = getStats(monthTxs);
  const monthBalance = stats.received - stats.spent;              // saved this month
  const carry = getCarryOverBalance(ym.y, ym.m);                  // same as the original app
  const balance = carry + monthBalance;                           // original "Remaining balance"
  const isCurrent = ym.y === now.getFullYear() && ym.m === now.getMonth();
  const anchor = toKey(new Date(ym.y, ym.m, 1));
  const range = periodRange('month', anchor);
  const prevRange = previousRange('month', range);

  const ins = useMemo(() => periodInsights(transactions, range, prevRange),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [transactions, range.from]);
  const daily = useMemo(() => rangeSeries(transactions, range.from, range.to), [transactions, range.from, range.to]);
  const reminders = useMemo(() => recurringPayments(transactions, ym.y, ym.m), [transactions, ym.y, ym.m]);
  const usual = useMemo(() => {
    const prev = monthlySeries(transactions, ym.y, ym.m - 1, 3).filter(b => b.spent > 0);
    return prev.length ? prev.reduce((s, b) => s + b.spent, 0) / prev.length : 0;
  }, [transactions, ym.y, ym.m]);

  const catLabel = (id) => t((CATEGORIES.find(c => c.id === id) || { label: id }).label);
  const cats = ins.cats.map((c, i) => ({ ...c, label: catLabel(c.id), color: CHART_TONES[i % CHART_TONES.length] }));
  const savingsPct = stats.received > 0 ? (monthBalance / stats.received) * 100 : 0;
  const usualPct = usual > 0 ? (stats.spent / usual) * 100 : null;
  const recent = monthTxs.slice(0, 6);
  const todayIdx = isCurrent ? now.getDate() - 1 : undefined;
  const mLabel = (m, y) => `${(lang === 'hi' ? MONTHS_SHORT_HI : MONTHS_SHORT)[m]}${y !== now.getFullYear() ? ` ’${String(y).slice(2)}` : ''}`;
  const monthName = new Date(ym.y, ym.m).toLocaleString(lang === 'hi' ? 'hi-IN' : 'en-IN', { month: 'long' });

  const hour = now.getHours();
  const greeting = hour < 12 ? t('Good Morning') : hour < 17 ? t('Good Afternoon') : t('Good Evening');
  const waiting = unread.convs.filter(c => c.last && c.last.from !== 'admin').length;

  // Insight cards (only those backed by data)
  const cards = [];
  if (ins.spentChange !== null) {
    const up = ins.spentChange > 0;
    cards.push({ tone: up ? 'ins-rose' : 'ins-teal', Icon: up ? TrendingUp : TrendingDown,
      title: `${t('Spending')} ${up ? t('up') : t('down')} ${Math.abs(ins.spentChange).toFixed(0)}%`,
      text: `${inr(stats.spent)} ${t('vs')} ${inr(ins.prev.spent)} ${t('last month')}` });
  }
  if (cats[0]) cards.push({ tone: 'ins-gold', Icon: Trophy, title: `${cats[0].label}: ${Math.round(cats[0].share * 100)}% ${t('of spending')}`, text: `${inr(cats[0].amount)} ${t('this month')}` });
  if (ins.projection) cards.push({ tone: 'ins-navy', Icon: Sparkles, title: `${t('At this pace')} ≈ ${inr(ins.projection)}`, text: `${t('Avg')} ${inr(ins.avgDaily)}/${t('day')} · ${ins.daysElapsed}/${ins.totalDays} ${t('days')}` });
  if (ins.largest) cards.push({ tone: 'ins-ivory', Icon: ArrowUpRight, title: `${t('Biggest expense')}: ${inr(ins.largest.amount)}`, text: `${ins.largest.note || catLabel(ins.largest.category)} · ${prettyDate(ins.largest.date, lang, { day: 'numeric', month: 'short' })}` });
  if (ins.unusual.length) cards.push({ tone: 'ins-rose', Icon: AlertTriangle, title: `${ins.unusual.length} ${t('larger than usual')}`, text: `${t('Above')} ${inr(ins.threshold)} · ${ins.unusual.map(u => inr(u.amount)).join(', ')}` });

  return (
    <>
      <div className="page">
        {/* ═══ COMMAND HEADER ═══ */}
        <section className="cc-top">
          <div className="wrap">
            <div className="cc-row">
              <div className="cc-profile">
                <span className="cc-avatar photo" aria-hidden="true"><FaceAvatar who="son" size={44} /></span>
                <div style={{ minWidth: 0 }}>
                  <div className="cc-hello">{greeting} 👋</div>
                  <div className="cc-name">{t('Command Center')}</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="cc-iconbtn" onClick={() => onTabChange('queries')} aria-label={`${t('Chats')}: ${unread.total}`}>
                  <Bell size={19} />
                  {unread.total > 0 && <span className="badge">{unread.total}</span>}
                </button>
                <button className="cc-iconbtn hide-desktop" onClick={() => onTabChange('settings')} aria-label={t('Settings')}>
                  <Gear size={19} />
                </button>
              </div>
            </div>

            <div className="month-strip" role="tablist" aria-label={t('Month')}>
              {months.map(({ y, m }) => {
                const on = y === ym.y && m === ym.m;
                return (
                  <button key={`${y}-${m}`} role="tab" aria-selected={on} className={`month-pill ${on ? 'on' : ''}`}
                    ref={on ? (el) => el?.scrollIntoView({ inline: 'center', block: 'nearest' }) : undefined}
                    onClick={() => setYm({ y, m })}>
                    {mLabel(m, y)}
                  </button>
                );
              })}
            </div>

            <div className="cc-balance glow reveal">
              <MoneyFX coins={5} />
              <div className="cc-balance-label">{monthName} {t('balance')}</div>
              {loading ? <Skeleton h={50} w={220} r={12} style={{ marginTop: 8, background: 'rgba(255,255,255,.12)' }} />
                : <Money value={balance} className={`cc-amount ${balance < 0 ? 'neg' : ''}`} />}
              {!loading && carry !== 0 && <div className="cc-carry">{t('Last month')} {carry > 0 ? '+' : '−'}{inr(Math.abs(carry))}</div>}
              <div className="cc-split">
                <div className="cc-split-bar" aria-hidden="true">
                  <i style={{ flexGrow: Math.max(stats.spent, 0.0001), background: '#d07a62' }} />
                  <i style={{ flexGrow: Math.max(balance, 0.0001), background: '#58b08a' }} />
                </div>
                <div className="cc-split-legend">
                  <div><small><i style={{ background: '#58b08a' }} />{t('Received')}</small><b>{inr(stats.received)}</b></div>
                  <div><small><i style={{ background: '#d07a62' }} />{t('Spent')}</small><b>{inr(stats.spent)}</b></div>
                  <div><small><i style={{ background: '#7fa8c9' }} />{t('Rent & Fees')}</small><b>{inr(stats.fixed)}</b></div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="wrap">
          {/* ═══ QUICK ACTIONS ═══ */}
          <div className="cc-actions reveal">
            {[
              ['credit', t('Received'), ArrowDownLeft, 'var(--income)', 'var(--income-bg)'],
              ['debit', t('Expense'), ArrowUpRight, 'var(--expense)', 'var(--expense-bg)'],
              ['fixed', t('Rent/Fee'), House, 'var(--fixed)', 'var(--fixed-bg)'],
            ].map(([type, label, Icon, c, bg]) => (
              <button key={type} className="cc-action" onClick={() => setDrawer({ type })}>
                <span className="ico" style={{ background: bg, color: c }}><Icon size={21} /></span>
                <em>{label}</em>
              </button>
            ))}
            <button className="cc-action" onClick={() => onTabChange('insights')}>
              <span className="ico" style={{ background: 'var(--gold-soft)', color: 'var(--gold-deep)' }}><FileText size={21} /></span>
              <em>{t('Report')}</em>
            </button>
          </div>

          <div className="dash-grid" style={{ marginTop: 16 }}>
            <div className="stack">
              {/* Unread / waiting chats */}
              {(unread.total > 0 || waiting > 0) && (
                <button className="alert-strip reveal" onClick={() => onTabChange('queries')}>
                  <span className="a-ico"><MessageCircle size={18} /></span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <b>{unread.total > 0 ? `${unread.total} ${t('new message(s) from Papa')}` : `${waiting} ${t('chat(s) need your reply')}`}</b>
                    <small>{t('Tap to open chats')}</small>
                  </span>
                  <ChevronRight size={18} color="var(--t3)" />
                </button>
              )}

              {/* Savings progress */}
              <div className="card save-card reveal" style={{ '--i': 1 }}>
                <Ring pct={savingsPct} color={savingsPct >= 0 ? 'var(--income)' : 'var(--expense)'}>
                  <b>{stats.received > 0 ? `${Math.round(savingsPct)}%` : '—'}</b>
                  <small>{t('saved')}</small>
                </Ring>
                <div className="save-copy">
                  <h3><PiggyBank size={16} style={{ verticalAlign: -3, marginRight: 6, color: 'var(--gold-deep)' }} />{t('Savings progress')}</h3>
                  <p>{stats.received > 0
                    ? `${inr(Math.max(monthBalance, 0))} ${t('saved this month from')} ${inr(stats.received)}`
                    : t('No money received this month yet')}</p>
                  {usualPct !== null && (
                    <span className="pace" style={{ background: usualPct > 100 ? 'var(--expense-bg)' : 'var(--income-bg)', color: usualPct > 100 ? 'var(--expense)' : 'var(--income)' }}>
                      {usualPct > 100 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                      {Math.round(usualPct)}% {t('of a usual month')} ({inr(usual)})
                    </span>
                  )}
                </div>
              </div>

              {/* Daily spending */}
              <div className="card card-pad reveal" style={{ '--i': 2 }}>
                <div className="card-head">
                  <div>
                    <div className="card-title">{t('Daily spending')}</div>
                    <div className="card-sub">{monthName} · {t('tap a bar for details')}</div>
                  </div>
                </div>
                {loading ? <Skeleton h={190} r={14} /> : (
                  <BarChart height={190} highlight={todayIdx}
                    data={daily.map(d => ({ ...d, tipLabel: prettyDate(d.from, lang, { day: 'numeric', month: 'short' }) }))}
                    series={[{ key: 'spent', label: t('Spent'), color: '#0f4c5c' }, { key: 'received', label: t('Received'), color: '#c9a24d' }]} />
                )}
              </div>

              {/* Insights carousel */}
              {cards.length > 0 && (
                <section className="reveal" style={{ '--i': 3 }}>
                  <div className="section-header">
                    <span className="section-title">{t('Monthly insights')}</span>
                    <button className="link-btn" onClick={() => onTabChange('insights')}>{t('More')} <ChevronRight size={14} /></button>
                  </div>
                  <div className="ins-scroll">
                    {cards.map((c, i) => (
                      <article key={i} className={`ins-card ${c.tone}`}>
                        <span className="ins-ico"><c.Icon size={18} /></span>
                        <b>{c.title}</b>
                        <p>{c.text}</p>
                      </article>
                    ))}
                  </div>
                </section>
              )}
            </div>

            <div className="stack">
              {/* Categories */}
              <div className="card card-pad reveal" style={{ '--i': 2 }}>
                <div className="card-head">
                  <div>
                    <div className="card-title">{t('Where the money went')}</div>
                    <div className="card-sub">{t('Expenses by category')}</div>
                  </div>
                </div>
                {cats.length === 0 ? <EmptyState title={t('No expenses this month')} /> : (
                  <div style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' }}>
                    <Donut items={cats} size={150} thickness={20} centerLabel={t('Spent')} centerValue={inr(stats.spent)} />
                    <div style={{ flex: '1 1 180px', minWidth: 0 }}><ShareBars items={cats} max={5} /></div>
                  </div>
                )}
              </div>

              {/* Upcoming reminders */}
              <div className="card card-pad reveal" style={{ '--i': 3 }}>
                <div className="card-head">
                  <div>
                    <div className="card-title"><CalendarClock size={16} style={{ verticalAlign: -3, marginRight: 6, color: 'var(--fixed)' }} />{t('Payment reminders')}</div>
                    <div className="card-sub">{t('Found from your repeating rent & fees')}</div>
                  </div>
                  <button className="link-btn" onClick={() => onTabChange('fixed')}>{t('Rent')} <ChevronRight size={14} /></button>
                </div>
                {reminders.length === 0 ? (
                  <p style={{ fontSize: 13, color: 'var(--t3)' }}>{t('No repeating payments found yet.')}</p>
                ) : (
                  <div className="rem-list">
                    {reminders.map(r => (
                      <div className="rem" key={r.amount}>
                        <span className="rem-date"><b>{r.day}</b><small>{(lang === 'hi' ? MONTHS_SHORT_HI : MONTHS_SHORT)[ym.m]}</small></span>
                        <div className="rem-info">
                          <div className="rem-title">{catLabel(r.category)} · {inr(r.amount)}</div>
                          <div className="rem-sub">{r.status === 'paid'
                            ? `${t('Paid on')} ${prettyDate(r.paidTx.date, lang, { day: 'numeric', month: 'short' })}`
                            : `${t('Usually paid around the')} ${r.day}`}</div>
                        </div>
                        <span className={`status-chip ${r.status}`}>{t(r.status === 'paid' ? 'Paid' : r.status === 'late' ? 'Overdue' : 'Due')}</span>
                        {r.status !== 'paid' && (
                          <button className="btn btn-sm btn-ghost" onClick={() => setDrawer({ type: 'fixed' })} aria-label={t('Record payment')}><Plus size={14} /></button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent */}
              <div className="reveal" style={{ '--i': 4 }}>
                <div className="section-header">
                  <span className="section-title">{t('Recent entries')}</span>
                  <button className="link-btn" onClick={() => onTabChange('transactions')}>{t('See all')} <ChevronRight size={14} /></button>
                </div>
                <div className="card tx-list">
                  {loading ? (
                    <div className="card-pad" style={{ display: 'grid', gap: 14 }}>{[0, 1, 2].map(i => <Skeleton key={i} h={40} />)}</div>
                  ) : recent.length === 0 ? (
                    <EmptyState title={t('No entries this month')} text={t('Use the quick actions above to add one')} />
                  ) : recent.map(tx => (
                    <TransactionCard key={tx.id} tx={tx} queries={queries[tx.id] || []} unreadCount={unread.byTx[tx.id] || 0} onTap={setSelectedTx} isViewer={false} />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <button className="fab" onClick={() => setDrawer({ type: null })} aria-label={t('Add entry')}><Plus size={26} /></button>

      {selectedTx && (
        <ReceiptModal tx={selectedTx} onClose={() => setSelectedTx(null)}
          onEdit={(tx) => { setEditTx(tx); setDrawer({ type: tx.type }); }}
          onDelete={(tx) => deleteTransaction(tx.id)}
          onMessage={(tx) => setChatTx(tx)} messageLabel={t('Message Papa')} />
      )}
      {drawer && (
        <AddEntryDrawer editTx={editTx} defaultType={drawer.type}
          onClose={() => { setDrawer(null); setEditTx(null); }} />
      )}
      {chatTx && <ChatThread tx={chatTx} role="admin" onClose={() => setChatTx(null)} />}
    </>
  );
}
