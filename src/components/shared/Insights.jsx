import React, { useMemo, useState } from 'react';
import { Download, Printer, Share2, TrendingUp, TrendingDown, AlertTriangle, Trophy, Lightbulb, Wallet, CalendarDays } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useLang } from '../../context/LanguageContext';
import { Segmented, Stepper, Delta, EmptyState, CHART_TONES } from './ui';
import { BarChart, TrendLine, Donut, ShareBars } from './charts';
import { toast } from './toast';
import { generateWhatsAppSummary } from '../../utils/export';
import {
  todayKey, periodRange, previousRange, shiftAnchor, periodInsights, rangeSeries, monthlySeries,
  inr, rangeLabel, prettyDate, toCSV, downloadText, fromKey, MONTHS_SHORT,
} from '../../utils/finance';

/** Admin: Insights & Reports for any week / month / year / custom range. Read-only over existing data. */
export default function Insights() {
  const { transactions, getCarryOverBalance, getMonthTransactions, getStats, CATEGORIES } = useData();
  const { t, lang } = useLang();
  const [kind, setKind] = useState('month');
  const [anchor, setAnchor] = useState(todayKey());
  const [custom, setCustom] = useState({ from: periodRange('month', todayKey()).from, to: todayKey() });

  const range = kind === 'custom' ? { from: custom.from <= custom.to ? custom.from : custom.to, to: custom.from <= custom.to ? custom.to : custom.from } : periodRange(kind, anchor);
  const prev = previousRange(kind, range);
  const ins = useMemo(() => periodInsights(transactions, range, prev),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [transactions, range.from, range.to]);
  const series = useMemo(() => rangeSeries(transactions, range.from, range.to), [transactions, range.from, range.to]);
  const a = fromKey(range.to > todayKey() ? todayKey() : range.to);
  const trend = useMemo(() => monthlySeries(transactions, a.getFullYear(), a.getMonth(), 6)
    .map(b => ({ ...b, label: MONTHS_SHORT[b.month], tipLabel: `${MONTHS_SHORT[b.month]} ${b.year}` })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [transactions, a.getFullYear(), a.getMonth()]);

  const catLabel = (id) => t((CATEGORIES.find(c => c.id === id) || { label: id }).label);
  const cats = ins.cats.map((c, i) => ({ ...c, label: catLabel(c.id), color: CHART_TONES[i % CHART_TONES.length] }));
  const s = ins.stats;
  const net = s.received - s.spent;
  const nextDisabled = kind !== 'custom' && periodRange(kind, shiftAnchor(kind, anchor, 1)).from > todayKey();

  // Running balance with carry-forward (the original app's balance), for the month of the period end.
  const carry = getCarryOverBalance(a.getFullYear(), a.getMonth());
  const mStats = getStats(getMonthTransactions(a.getFullYear(), a.getMonth()));
  const running = carry + mStats.received - mStats.spent;

  const observations = [];
  if (ins.spentChange !== null) observations.push({ Icon: ins.spentChange > 0 ? TrendingUp : TrendingDown, tone: ins.spentChange > 0 ? 'var(--expense)' : 'var(--income)',
    title: `${t('Spending')} ${ins.spentChange > 0 ? t('up') : t('down')} ${Math.abs(ins.spentChange).toFixed(0)}% ${t('vs previous period')}`, text: `${inr(s.spent)} ${t('vs')} ${inr(ins.prev.spent)}` });
  if (ins.savingsRate !== null) observations.push({ Icon: Wallet, tone: 'var(--teal)', title: `${t('Saved')} ${Math.round(ins.savingsRate)}% ${t('of money received')}`, text: `${inr(net)} ${t('left of')} ${inr(s.received)}` });
  if (cats[0]) observations.push({ Icon: Trophy, tone: 'var(--gold-deep)', title: `${t('Top category')}: ${cats[0].label}`, text: `${inr(cats[0].amount)} · ${Math.round(cats[0].share * 100)}% ${t('of spending')}` });
  if (ins.daysElapsed > 0 && s.spent > 0) observations.push({ Icon: CalendarDays, tone: 'var(--fixed)', title: `${t('Average')} ${inr(ins.avgDaily)} ${t('per day')}`, text: ins.projection ? `${t('At this pace')} ≈ ${inr(ins.projection)} ${t('for the full period')}` : `${ins.daysElapsed} ${t('days')}` });
  if (ins.unusual.length) observations.push({ Icon: AlertTriangle, tone: 'var(--expense)', title: `${ins.unusual.length} ${t('larger than usual')}`, text: ins.unusual.map(u => `${inr(u.amount)} · ${u.note || catLabel(u.category)}`).join(' | ') });
  if (ins.largest) observations.push({ Icon: Lightbulb, tone: 'var(--warn)', title: `${t('Biggest expense')}: ${inr(ins.largest.amount)}`, text: `${ins.largest.note || catLabel(ins.largest.category)} · ${prettyDate(ins.largest.date, lang)}` });

  function exportCSV() {
    const rows = [...ins.list].sort((x, y) => x.date.localeCompare(y.date));
    downloadText(`hisab-kitab_${range.from}_to_${range.to}.csv`, toCSV(rows, (id) => (CATEGORIES.find(c => c.id === id) || { label: id }).label));
    toast(t('CSV downloaded'), { sub: `${rows.length} ${t('entries')}` });
  }

  return (
    <div className="page">
      <div className="wrap" style={{ maxWidth: 1000 }}>
        <header className="ph">
          <div>
            <p className="ph-kicker">{t('Reports & analysis')}</p>
            <h1 className="ph-title">{t('Insights')}</h1>
          </div>
        </header>

        <div className="no-print">
          <Segmented value={kind} onChange={(k) => { setKind(k); setAnchor(todayKey()); }} ariaLabel={t('Period')}
            options={[['day', t('Day')], ['week', t('Week')], ['month', t('Month')], ['year', t('Year')], ['custom', t('Custom')]]} />
          <div style={{ marginTop: 10 }}>
            {kind === 'custom' ? (
              <div className="two-col">
                <div className="input-group"><label>{t('From')}</label><input type="date" className="input" value={custom.from} onChange={e => setCustom(c => ({ ...c, from: e.target.value }))} /></div>
                <div className="input-group"><label>{t('To')}</label><input type="date" className="input" value={custom.to} onChange={e => setCustom(c => ({ ...c, to: e.target.value }))} /></div>
              </div>
            ) : (
              <Stepper label={rangeLabel(range, lang)} onPrev={() => setAnchor(x => shiftAnchor(kind, x, -1))} onNext={() => setAnchor(x => shiftAnchor(kind, x, 1))} nextDisabled={nextDisabled} />
            )}
          </div>
        </div>
        <p className="print-only" style={{ fontSize: 14, fontWeight: 700, margin: '8px 0 12px' }}>Hisab-Kitab · {rangeLabel(range, lang)}</p>

        <section className="ins-head-card reveal" style={{ marginTop: 14 }}>
          <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--gold-2)', letterSpacing: '.04em', textTransform: 'uppercase' }}>{rangeLabel(range, lang)}</div>
          <div className="ins-head-grid">
            <div><small>{t('Received')}</small><b>{inr(s.received)}</b><Delta pct={ins.receivedChange} /></div>
            <div><small>{t('Spent')}</small><b>{inr(s.spent)}</b><Delta pct={ins.spentChange} invert /></div>
            <div><small>{t('Saved')}</small><b style={{ color: net < 0 ? '#f4b4a1' : '#a6e0c3' }}>{inr(net, { sign: true })}</b></div>
            <div><small>{t('Rent & Fees')}</small><b>{inr(s.fixed)}</b></div>
          </div>
          <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid rgba(255,255,255,.1)', fontSize: 12, color: 'rgba(226,232,240,.75)' }}>
            {t('Running balance incl. carry-forward')} ({new Date(a.getFullYear(), a.getMonth()).toLocaleString('en-IN', { month: 'short', year: 'numeric' })}): <b style={{ color: '#fff', fontFamily: 'var(--font-num)' }}>{inr(running)}</b>
          </div>
        </section>

        <div className="split-2" style={{ marginTop: 16 }}>
          <div className="card card-pad reveal" style={{ '--i': 1 }}>
            <div className="card-head"><div><div className="card-title">{t('Income vs expenses')}</div><div className="card-sub">{t('Comparison over the period')}</div></div></div>
            {s.count === 0 ? <EmptyState title={t('No data for this period')} /> : (
              <BarChart height={210} data={series.map(b => ({ ...b, tipLabel: rangeLabel(b, lang) }))}
                series={[{ key: 'received', label: t('Received'), color: '#c9a24d' }, { key: 'spent', label: t('Spent'), color: '#0f4c5c' }]} />
            )}
          </div>
          <div className="card card-pad reveal" style={{ '--i': 2 }}>
            <div className="card-head"><div><div className="card-title">{t('Monthly savings trend')}</div><div className="card-sub">{t('Received minus spent, last 6 months')}</div></div></div>
            <TrendLine data={trend} valueKey="net" height={210} />
          </div>
        </div>

        <div className="split-2" style={{ marginTop: 16 }}>
          <div className="card card-pad reveal" style={{ '--i': 3 }}>
            <div className="card-head"><div className="card-title">{t('Expense categories')}</div></div>
            {cats.length === 0 ? <EmptyState title={t('No expenses in this period')} /> : (
              <div style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' }}>
                <Donut items={cats} size={160} centerLabel={t('Spent')} centerValue={inr(s.spent)} />
                <div style={{ flex: '1 1 200px', minWidth: 0 }}><ShareBars items={cats} max={7} /></div>
              </div>
            )}
          </div>
          <div className="card card-pad reveal" style={{ '--i': 4 }}>
            <div className="card-head"><div className="card-title">{t('Observations')}</div></div>
            {observations.length === 0 ? <EmptyState title={t('Nothing to report yet')} /> : (
              <div className="insight-list">
                {observations.map((o, i) => (
                  <div className="insight" key={i}>
                    <span className="insight-icon" style={{ background: 'var(--surface-2)', color: o.tone, border: '1px solid var(--border)' }}><o.Icon size={17} /></span>
                    <div><div className="insight-title">{o.title}</div><div className="insight-text">{o.text}</div></div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <section className="card card-pad reveal no-print" style={{ marginTop: 16, '--i': 5 }}>
          <div className="card-head"><div><div className="card-title">{t('Download report')}</div><div className="card-sub">{rangeLabel(range, lang)} · {s.count} {t('entries')}</div></div></div>
          <div className="export-row">
            <button className="export-btn" onClick={exportCSV} disabled={!s.count}>
              <span style={{ background: 'var(--income-bg)', color: 'var(--income)' }}><Download size={19} /></span>CSV
            </button>
            <button className="export-btn" onClick={() => window.print()}>
              <span style={{ background: 'var(--teal-soft)', color: 'var(--teal)' }}><Printer size={19} /></span>PDF
            </button>
            <button className="export-btn" onClick={() => window.open(generateWhatsAppSummary(ins.list, rangeLabel(range, 'en')), '_blank', 'noopener')} disabled={!s.count}>
              <span style={{ background: 'rgba(37,211,102,.12)', color: '#1a9e4f' }}><Share2 size={19} /></span>WhatsApp
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
