import React, { useMemo, useRef, useState } from 'react';
import { House, Lock, ChevronRight, Smile, AlertTriangle, Meh, Hourglass, Wallet, ChevronLeft, TrendingUp, TrendingDown } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useLang } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import TransactionCard from '../shared/TransactionCard';
import ReceiptModal from '../shared/ReceiptModal';
import QueryDesk from './QueryDesk';
import { Money, EmptyState, Skeleton } from '../shared/ui';
import { useChatUnread } from '../shared/useChatUnread';
import { MoneyFX, Ring, Sparkles, FaceAvatar } from '../shared/fx';
import { Toran, Mandala, BgOrbs } from '../shared/art';
import { inr } from '../../utils/finance';
import MonthStrip from '../shared/MonthStrip';
import { useViewMonth, useMonthList, setViewMonth, shiftViewMonth } from '../../utils/viewMonth';

/*
 * GHAR KA HISAB — Papa's home.
 * Current month view. Baki uses the original formula (last month's remainder + received − spent).
 * Read-only: the only action is asking a question about an entry.
 */
export default function ViewerDashboard({ onTabChange }) {
  const { transactions, getMonthTransactions, getStats, getCarryOverBalance, queries, loading, CATEGORIES } = useData();
  const { logout } = useAuth();
  const { lang, toggleLanguage, t } = useLang();
  const unread = useChatUnread('viewer');
  const [selectedTx, setSelectedTx] = useState(null);
  const [askTx, setAskTx] = useState(null);

  const now = new Date();
  const ym = useViewMonth();
  const months = useMonthList(transactions);
  const isNow = ym.y === now.getFullYear() && ym.m === now.getMonth();
  const touch = useRef(null);
  const monthTxs = getMonthTransactions(ym.y, ym.m);
  const stats = getStats(monthTxs);
  // Same balance as the original app: last month's remainder + this month's received − spent.
  const carry = getCarryOverBalance(ym.y, ym.m);
  const baki = carry + stats.received - stats.spent;
  const available = stats.received + Math.max(carry, 0);
  const pct = available > 0 ? Math.min((stats.spent / available) * 100, 100) : (stats.spent > 0 ? 100 : 0);
  const monthName = new Date(ym.y, ym.m, 1).toLocaleString(lang === 'hi' ? 'hi-IN' : 'en-IN', { month: 'long', year: 'numeric' });

  // Where the money went (this month, normal kharch only) and comparison with the month before.
  const cats = useMemo(() => {
    const map = new Map();
    for (const x of monthTxs) if (x.type === 'debit') map.set(x.category || 'misc', (map.get(x.category || 'misc') || 0) + x.amount);
    const total = [...map.values()].reduce((a, b) => a + b, 0) || 1;
    return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5)
      .map(([id, v]) => ({ id, v, pct: (v / total) * 100, c: CATEGORIES.find(c => c.id === id) || { label: id, emoji: '🗂️' } }));
  }, [monthTxs, CATEGORIES]);
  const prevSpent = useMemo(() => {
    const d = new Date(ym.y, ym.m - 1, 1);
    return getStats(getMonthTransactions(d.getFullYear(), d.getMonth())).spent;
  }, [ym.y, ym.m, getStats, getMonthTransactions]);
  const diffPct = prevSpent > 0 ? Math.round(((stats.spent - prevSpent) / prevSpent) * 100) : null;
  const canNext = !isNow;
  const canPrev = months.length && !(months[0].y === ym.y && months[0].m === ym.m);
  const onTouchStart = (e) => { touch.current = e.touches[0].clientX; };
  const onTouchEnd = (e) => {
    if (touch.current == null) return;
    const dx = e.changedTouches[0].clientX - touch.current;
    touch.current = null;
    if (dx > 60 && canPrev) shiftViewMonth(-1);
    else if (dx < -60 && canNext) shiftViewMonth(1);
  };

  let status = { cls: 'good', Icon: Smile, text: t('All good this month') };
  if (stats.received === 0 && stats.spent === 0) status = { cls: 'none', Icon: Hourglass, text: t('Nothing recorded yet this month') };
  else if (stats.received === 0) status = { cls: 'high', Icon: AlertTriangle, text: t('Spending without money received') };
  else if (pct > 85) status = { cls: 'high', Icon: AlertTriangle, text: t('Spending is very high') };
  else if (pct > 60) status = { cls: 'mid', Icon: Meh, text: t('Spending is getting high') };

  const hour = now.getHours();
  const hello = hour < 12 ? t('Good morning, Papa') : hour < 17 ? t('Namaste, Papa') : t('Good evening, Papa');
  // Every entry of the chosen month (Mila, Kharch, Kiraya/Fees), newest first — no limit.
  const recent = [...monthTxs].sort((a, b) => `${b.date} ${b.time || ''}`.localeCompare(`${a.date} ${a.time || ''}`));

  return (
    <>
      <div className="page papa ghar">
        <BgOrbs tone="warm" />
        {/* ── Photo hero (the family photo sits at the very top, under the status bar) ── */}
        <section className="papa-hero">
          <img className="papa-hero-img" src="/family-login-bg-720.webp" srcSet="/family-login-bg-720.webp 720w, /family-login-bg.webp 1199w"
            sizes="(min-width: 640px) 560px, 100vw" alt="" fetchPriority="high" decoding="async" />
          <span className="papa-hero-shade" />
          <Toran className="hero-toran" />
          <Sparkles n={8} />
          <div className="papa-hero-bar wrap ghar-wrap">
            <div style={{ display: 'flex', gap: 8, marginLeft: 'auto' }}>
              <button className="glass-btn" onClick={toggleLanguage} aria-label={lang === 'en' ? 'हिंदी' : 'English'}>{lang === 'en' ? 'हिं' : 'EN'}</button>
              <button className="glass-btn" onClick={logout} aria-label={t('Lock')}><Lock size={17} /></button>
            </div>
          </div>
          <div className="papa-hero-copy wrap ghar-wrap reveal">
            <div className="papa-chip"><House size={14} /> {t('Ghar Ka Hisab')} · {monthName}</div>
            <h1>{hello} <span className="wave">🙏</span></h1>
          </div>
        </section>

        <div className="wrap ghar-wrap papa-body">
          <Mandala className="papa-mandala" />
          <MonthStrip months={months} value={ym} onChange={setViewMonth} lang={lang} ariaLabel={t('Month')} />

          {/* ── Baki: big amount on an animated gold-and-teal card (swipe ← → to change month) ── */}
          <section className="baki-card reveal" key={`${ym.y}-${ym.m}`} style={{ '--i': 1 }} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
            <button className="baki-nav prev" disabled={!canPrev} onClick={() => shiftViewMonth(-1)} aria-label={t('Previous month')}><ChevronLeft size={18} /></button>
            <button className="baki-nav next" disabled={!canNext} onClick={() => shiftViewMonth(1)} aria-label={t('Next month')}><ChevronRight size={18} /></button>
            <MoneyFX coins={6} />
            <div className="baki-main">
              <div className="baki-left">
                <div className="baki-label"><Wallet size={15} /> {t('Baki')}</div>
                {loading ? <Skeleton h={50} w={170} r={12} style={{ marginTop: 10, background: 'rgba(255,255,255,.14)' }} />
                  : <Money value={baki} className={`baki-amt ${baki < 0 ? 'neg' : ''}`} duration={900} />}
                {!loading && carry !== 0 && <div className="baki-carry">{t('Last month')} {carry > 0 ? '+' : '−'}₹{Math.abs(carry).toLocaleString('en-IN')}</div>}
              </div>
              <Ring pct={loading ? 0 : pct} size={104} stroke={10} color={pct > 85 ? 'url(#ringHot)' : 'url(#ringGold)'}>
                <b className="num-inline">{Math.round(pct)}%</b>
                <small>{t('used')}</small>
              </Ring>
            </div>
            <div className="baki-foot">
              <span><i className="dot in" />{t('Mila')} <b>{inr(stats.received)}</b></span>
              <span><i className="dot out" />{t('Kharch')} <b>{inr(stats.spent)}</b></span>
            </div>
          </section>

          <div className="ghar-status-row reveal" style={{ '--i': 2 }}>
            <div className={`ghar-status ${status.cls}`}><status.Icon size={18} /> {status.text}</div>
            {diffPct !== null && stats.spent > 0 && (
              <div className={`ghar-status ${diffPct > 0 ? 'high' : 'good'}`}>
                {diffPct > 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />} {Math.abs(diffPct)}% {diffPct > 0 ? t('more than last month') : t('less than last month')}
              </div>
            )}
          </div>

          {/* Mila / Kharch / Kiraya */}
          <div className="ghar-tiles">
            {[
              ['in', t('Mila'), stats.received, '💰'],
              ['out', t('Kharch'), stats.spent, '🛒'],
              ['fix', t('Kiraya/Fees'), stats.fixed, '🏠'],
            ].map(([k, label, val, emo], i) => (
              <button className={`ghar-tile tile-${k} reveal`} key={k} style={{ '--i': 3 + i }}
                onClick={() => onTabChange(k === 'fix' ? 'fixed' : 'transactions')}>
                <span className="ti emo">{emo}</span>
                <small>{label}</small>
                {loading ? <Skeleton h={22} w="80%" /> : <Money value={val} className="ghar-tile-val" />}
              </button>
            ))}
          </div>

          {/* Where the money went */}
          {cats.length > 0 && (
            <section className="cat-card reveal" style={{ '--i': 6 }}>
              <div className="ghar-list-head" style={{ margin: '0 0 12px' }}><h2>{t('Kharch kahan hua')}</h2></div>
              {cats.map(({ id, v, pct: p, c }, i) => (
                <div className="cat-row" key={id} style={{ '--i': i }}>
                  <span className="cat-emo">{c.emoji}</span>
                  <div className="cat-mid">
                    <div className="cat-top"><b>{t(c.label)}</b><span>{inr(v)}</span></div>
                    <div className="cat-bar"><i className={`c${i}`} style={{ '--w': `${Math.max(p, 3)}%` }} /></div>
                  </div>
                </div>
              ))}
            </section>
          )}

          {/* Recent entries (individual only) */}
          <div className="ghar-list-head">
            <h2>{t('All entries')} <span className="count-pill">{recent.length}</span></h2>
            <button className="link-btn" style={{ fontSize: 14 }} onClick={() => onTabChange('transactions')}>{t('See all')} <ChevronRight size={15} /></button>
          </div>
          <div className="ghar-list stagger reveal" style={{ '--i': 6 }}>
            {loading ? (
              <div style={{ padding: 16, display: 'grid', gap: 14 }}>{[0, 1, 2].map(i => <Skeleton key={i} h={42} />)}</div>
            ) : recent.length === 0 ? (
              <EmptyState title={t('No entries this month')} />
            ) : recent.map(tx => (
              <TransactionCard key={tx.id} tx={tx} queries={queries[tx.id] || []} unreadCount={unread.byTx[tx.id] || 0}
                onTap={setSelectedTx} onFlag={setAskTx} isViewer={true} />
            ))}
          </div>

          <div className="papa-foot">
            <FaceAvatar who="son" size={34} />
            <span>{t('Every rupee, shown honestly.')}</span>
          </div>
        </div>
      </div>

      {selectedTx && <ReceiptModal tx={selectedTx} onClose={() => setSelectedTx(null)} onMessage={setAskTx} messageLabel={t('Ask a question')} />}
      {askTx && <QueryDesk tx={askTx} onClose={() => setAskTx(null)} />}
    </>
  );
}
