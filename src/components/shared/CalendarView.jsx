import React, { useMemo } from 'react';
import { useLang } from '../../context/LanguageContext';
import { todayKey, inrCompact } from '../../utils/finance';

const WEEK_EN = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const WEEK_HI = ['सो', 'मं', 'बु', 'गु', 'शु', 'श', 'र'];
const pad = (n) => String(n).padStart(2, '0');

/**
 * Month calendar. Dots: green = received, red = expense, blue = rent/fees.
 * showAmounts=false hides per-day totals (used for Papa — individual entries only).
 */
export default function CalendarView({ year, month, txs, selected, onSelect, showAmounts = true }) {
  const { lang } = useLang();
  const today = todayKey();
  const first = new Date(year, month, 1);
  const lead = (first.getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();

  const byDay = useMemo(() => {
    const map = {};
    for (const t of txs) {
      const k = t.date;
      if (!map[k]) map[k] = { spent: 0, types: new Set(), n: 0 };
      map[k].n += 1;
      map[k].types.add(t.type);
      if (t.type === 'debit') map[k].spent += t.amount;
    }
    return map;
  }, [txs]);

  const maxSpent = Math.max(1, ...Object.values(byDay).map((d) => d.spent));
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push(<span key={`e${i}`} />);
  for (let d = 1; d <= days; d++) {
    const key = `${year}-${pad(month + 1)}-${pad(d)}`;
    const info = byDay[key];
    const heat = showAmounts && info?.spent ? Math.ceil((info.spent / maxSpent) * 3) : 0;
    const future = key > today;
    cells.push(
      <button key={key} type="button" disabled={future && !info}
        className={`cal-day ${key === today ? 'today' : ''} ${selected === key ? 'sel' : ''} ${heat ? `cal-heat-${heat}` : ''}`}
        onClick={() => onSelect(selected === key ? null : key)}
        aria-label={`${d}${info ? `, ${info.n} entries` : ''}`} aria-pressed={selected === key}>
        {d}
        {info && (
          <span className="dots">
            {info.types.has('credit') && <i style={{ background: 'var(--income)' }} />}
            {info.types.has('debit') && <i style={{ background: 'var(--expense)' }} />}
            {info.types.has('fixed') && <i style={{ background: 'var(--fixed)' }} />}
          </span>
        )}
        {showAmounts && info?.spent > 0 && <span className="amt">{inrCompact(info.spent)}</span>}
      </button>
    );
  }

  return (
    <div className="card cal">
      <div className="cal-week">{(lang === 'hi' ? WEEK_HI : WEEK_EN).map((w, i) => <span key={i}>{w}</span>)}</div>
      <div className="cal-grid">{cells}</div>
    </div>
  );
}
