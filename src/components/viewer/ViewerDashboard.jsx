import React, { useState } from 'react';
import { House, Lock, ArrowDownLeft, ArrowUpRight, ChevronRight, Smile, AlertTriangle, Meh, Hourglass } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useLang } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import TransactionCard from '../shared/TransactionCard';
import ReceiptModal from '../shared/ReceiptModal';
import QueryDesk from './QueryDesk';
import { Money, EmptyState, Skeleton } from '../shared/ui';
import { useChatUnread } from '../shared/useChatUnread';

/*
 * GHAR KA HISAB — Papa's home.
 * Current month view. Baki uses the original formula (last month's remainder + received − spent).
 * Read-only: the only action is asking a question about an entry.
 */
export default function ViewerDashboard({ onTabChange }) {
  const { getMonthTransactions, getStats, getCarryOverBalance, queries, loading } = useData();
  const { logout } = useAuth();
  const { lang, toggleLanguage, t } = useLang();
  const unread = useChatUnread('viewer');
  const [selectedTx, setSelectedTx] = useState(null);
  const [askTx, setAskTx] = useState(null);

  const now = new Date();
  const monthTxs = getMonthTransactions(now.getFullYear(), now.getMonth());
  const stats = getStats(monthTxs);
  // Same balance as the original app: last month's remainder + this month's received − spent.
  const carry = getCarryOverBalance(now.getFullYear(), now.getMonth());
  const baki = carry + stats.received - stats.spent;
  const available = stats.received + Math.max(carry, 0);
  const pct = available > 0 ? Math.min((stats.spent / available) * 100, 100) : (stats.spent > 0 ? 100 : 0);
  const monthName = now.toLocaleString(lang === 'hi' ? 'hi-IN' : 'en-IN', { month: 'long', year: 'numeric' });

  let status = { cls: 'good', Icon: Smile, text: t('All good this month') };
  if (stats.received === 0 && stats.spent === 0) status = { cls: 'none', Icon: Hourglass, text: t('Nothing recorded yet this month') };
  else if (stats.received === 0) status = { cls: 'high', Icon: AlertTriangle, text: t('Spending without money received') };
  else if (pct > 85) status = { cls: 'high', Icon: AlertTriangle, text: t('Spending is very high') };
  else if (pct > 60) status = { cls: 'mid', Icon: Meh, text: t('Spending is getting high') };

  const hour = now.getHours();
  const hello = hour < 12 ? t('Good morning, Papa') : hour < 17 ? t('Namaste, Papa') : t('Good evening, Papa');
  const recent = monthTxs.slice(0, 6);
  const barColor = pct > 85 ? 'linear-gradient(90deg,#d99a4e,#b4533b)' : pct > 60 ? 'linear-gradient(90deg,#e3c27a,#c98a2e)' : 'linear-gradient(90deg,#7cc4a0,#1f7a55)';

  return (
    <>
      <div className="page papa ghar">
        <div className="wrap ghar-wrap">
          <header className="ghar-top">
            <div className="ghar-brand">
              <span className="house"><House size={20} /></span>
              <div><b>{t('Ghar Ka Hisab')}</b><small>{monthName}</small></div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="ghar-btn" onClick={toggleLanguage} aria-label={lang === 'en' ? 'हिंदी' : 'English'}>{lang === 'en' ? 'हिं' : 'EN'}</button>
              <button className="ghar-btn" onClick={logout} aria-label={t('Lock')}><Lock size={17} /></button>
            </div>
          </header>

          <div className="ghar-hello reveal"><h1>{hello} 🙏</h1></div>

          {/* Baki medallion */}
          <section className="reveal" style={{ '--i': 1, marginTop: 16, borderRadius: 30, padding: '22px 20px 20px', position: 'relative', overflow: 'hidden',
            background: 'radial-gradient(260px 160px at 100% 0%, rgba(255,255,255,.55), transparent 70%), linear-gradient(150deg, #fff7e6 0%, #f6e3b4 55%, #e9c97f 100%)',
            border: '1px solid rgba(201,162,77,.45)', boxShadow: '0 22px 46px rgba(156,118,41,.22)' }}>
            <svg aria-hidden="true" width="180" height="180" viewBox="0 0 180 180" style={{ position: 'absolute', right: -50, bottom: -60, opacity: 0.25 }}>
              {[30, 50, 70, 88].map(r => <circle key={r} cx="90" cy="90" r={r} fill="none" stroke="#9c7629" strokeWidth="1.2" />)}
            </svg>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#7a5a1d' }}>{t('Baki')}</div>
            {loading ? <Skeleton h={52} w={200} r={12} style={{ marginTop: 10 }} />
              : <Money value={baki} className={`ghar-baki ${baki < 0 ? 'neg' : ''}`} duration={500} />}
            {!loading && carry !== 0 && <div style={{ fontSize: 14, fontWeight: 600, color: '#7a5a1d', marginTop: 4 }}>{t('Last month')} {carry > 0 ? '+' : '−'}₹{Math.abs(carry).toLocaleString('en-IN')}</div>}

            <div style={{ marginTop: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, fontWeight: 700, color: '#5c4415', marginBottom: 8 }}>
                <span>{t('Kharch')}</span>
                <span className="num-inline" style={{ fontFamily: 'var(--font-num)' }}>{Math.round(pct)}% {t('used')}</span>
              </div>
              <div style={{ height: 14, borderRadius: 999, background: 'rgba(11,29,44,.10)', overflow: 'hidden' }} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
                <div style={{ height: '100%', width: `${pct}%`, borderRadius: 999, background: barColor, transition: 'width .9s var(--ease-out)' }} />
              </div>
            </div>
          </section>

          <div className={`ghar-status ${status.cls} reveal`} style={{ '--i': 2 }}>
            <status.Icon size={18} /> {status.text}
          </div>

          {/* Mila / Kharch / Kiraya */}
          <div className="ghar-tiles">
            {[
              [t('Mila'), stats.received, ArrowDownLeft, '#1f7a55', 'rgba(31,122,85,.12)'],
              [t('Kharch'), stats.spent, ArrowUpRight, '#b4533b', 'rgba(180,83,59,.11)'],
              [t('Kiraya/Fees'), stats.fixed, House, '#36678a', 'rgba(54,103,138,.12)'],
            ].map(([label, val, Icon, c, bg], i) => (
              <div className="ghar-tile reveal" key={label} style={{ '--i': 3 + i }}>
                <span className="ti" style={{ background: bg, color: c }}><Icon size={22} /></span>
                <small>{label}</small>
                {loading ? <Skeleton h={22} w="80%" /> : <Money value={val} className="ghar-tile-val" />}
              </div>
            ))}
          </div>

          {/* Recent entries (individual only) */}
          <div className="ghar-list-head">
            <h2>{t('Recent entries')}</h2>
            <button className="link-btn" style={{ fontSize: 14 }} onClick={() => onTabChange('transactions')}>{t('See all')} <ChevronRight size={15} /></button>
          </div>
          <div className="ghar-list reveal" style={{ '--i': 6 }}>
            {loading ? (
              <div style={{ padding: 16, display: 'grid', gap: 14 }}>{[0, 1, 2].map(i => <Skeleton key={i} h={42} />)}</div>
            ) : recent.length === 0 ? (
              <EmptyState title={t('No entries this month')} />
            ) : recent.map(tx => (
              <TransactionCard key={tx.id} tx={tx} queries={queries[tx.id] || []} unreadCount={unread.byTx[tx.id] || 0}
                onTap={setSelectedTx} onFlag={setAskTx} isViewer={true} />
            ))}
          </div>
        </div>
      </div>

      {selectedTx && <ReceiptModal tx={selectedTx} onClose={() => setSelectedTx(null)} onMessage={setAskTx} messageLabel={t('Ask a question')} />}
      {askTx && <QueryDesk tx={askTx} onClose={() => setAskTx(null)} />}
    </>
  );
}
