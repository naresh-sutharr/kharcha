import React, { useEffect, useRef } from 'react';
import { MONTHS_SHORT, MONTHS_SHORT_HI } from '../../utils/finance';

/** Horizontally scrolling month pills; the selected one glides into the centre. */
export default function MonthStrip({ months, value, onChange, lang = 'en', tone = 'light', ariaLabel = 'Month' }) {
  const ref = useRef(null);
  const now = new Date();
  useEffect(() => {
    // Scroll only the strip itself (scrollIntoView could also shift the page sideways).
    const box = ref.current;
    const el = box?.querySelector('.ms-pill.on');
    if (box && el) box.scrollTo({ left: el.offsetLeft - (box.clientWidth - el.offsetWidth) / 2, behavior: 'smooth' });
  }, [value.y, value.m]);
  const names = lang === 'hi' ? MONTHS_SHORT_HI : MONTHS_SHORT;
  return (
    <div className={`ms ms-${tone}`} ref={ref} role="tablist" aria-label={ariaLabel}>
      {months.map(({ y, m }) => {
        const on = y === value.y && m === value.m;
        const isNow = y === now.getFullYear() && m === now.getMonth();
        return (
          <button key={`${y}-${m}`} role="tab" aria-selected={on} className={`ms-pill ${on ? 'on' : ''}`} onClick={() => onChange({ y, m })}>
            <span>{names[m]}</span>
            <small>{isNow ? (lang === 'hi' ? 'अभी' : 'Now') : `’${String(y).slice(2)}`}</small>
          </button>
        );
      })}
    </div>
  );
}
