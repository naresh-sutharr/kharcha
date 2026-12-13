import React, { useState } from 'react';
import { useWidth } from './ui';
import { inr, inrCompact } from '../../utils/finance';

// Lightweight SVG charts (no chart library). Measured width keeps text crisp.

function niceMax(v) {
  if (v <= 0) return 1000;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return step * p;
}

/**
 * Grouped bars. series: [{ key, label, color }], data: [{ label, [key]: number }]
 */
export function BarChart({ data, series, height = 210, highlight, valueLabel = inr }) {
  const [ref, w] = useWidth();
  const [active, setActive] = useState(null);
  const padL = 44, padR = 8, padT = 14, padB = 26;
  const innerW = Math.max(10, w - padL - padR);
  const innerH = height - padT - padB;
  const max = niceMax(Math.max(0, ...data.flatMap((d) => series.map((s) => d[s.key] || 0))));
  const groupW = innerW / Math.max(1, data.length);
  const barGap = 3;
  const barW = Math.max(3, Math.min(22, (groupW * 0.72 - barGap * (series.length - 1)) / series.length));
  const ticks = [0, 0.5, 1].map((f) => f * max);
  const labelEvery = Math.ceil(data.length / Math.max(1, Math.floor(innerW / 34)));
  const act = active !== null ? data[active] : null;

  return (
    <div ref={ref} className="chart" onMouseLeave={() => setActive(null)}>
      <svg width={w} height={height} role="img" aria-label={series.map((s) => s.label).join(' vs ')}>
        {ticks.map((t) => {
          const y = padT + innerH - (t / max) * innerH;
          return (
            <g key={t}>
              <line x1={padL} x2={w - padR} y1={y} y2={y} className="chart-grid" />
              <text x={padL - 8} y={y + 4} textAnchor="end" className="chart-axis">{inrCompact(t)}</text>
            </g>
          );
        })}
        {data.map((d, i) => {
          const gx = padL + i * groupW + (groupW - (barW * series.length + barGap * (series.length - 1))) / 2;
          const isHi = highlight === i || active === i;
          return (
            <g key={d.label + i} onMouseEnter={() => setActive(i)} onClick={() => setActive(active === i ? null : i)} style={{ cursor: 'pointer' }}>
              <rect x={padL + i * groupW} y={padT} width={groupW} height={innerH} fill="transparent" />
              {series.map((s, si) => {
                const v = d[s.key] || 0;
                const h = Math.max(v > 0 ? 2 : 0, (v / max) * innerH);
                return (
                  <rect key={s.key} className="chart-bar" x={gx + si * (barW + barGap)} y={padT + innerH - h}
                    width={barW} height={h} rx={Math.min(5, barW / 2)} fill={s.color}
                    opacity={active === null ? (highlight === undefined || isHi ? 1 : 0.55) : isHi ? 1 : 0.35}
                    style={{ transformOrigin: `0 ${padT + innerH}px`, animationDelay: `${i * 30}ms` }} />
                );
              })}
              {i % labelEvery === 0 && (
                <text x={padL + i * groupW + groupW / 2} y={height - 8} textAnchor="middle" className={`chart-axis ${isHi ? 'strong' : ''}`}>{d.label}</text>
              )}
            </g>
          );
        })}
      </svg>
      {act && (
        <div className="chart-tip" style={{ left: Math.min(Math.max(padL + active * groupW + groupW / 2, 70), w - 70) }}>
          <b>{act.tipLabel || act.label}</b>
          {series.map((s) => (
            <span key={s.key}><i style={{ background: s.color }} />{s.label}: {valueLabel(act[s.key] || 0)}</span>
          ))}
        </div>
      )}
      <div className="chart-legend">
        {series.map((s) => <span key={s.key}><i style={{ background: s.color }} />{s.label}</span>)}
      </div>
    </div>
  );
}

/** Line/area for a single series that can go negative (e.g. monthly savings). */
export function TrendLine({ data, valueKey = 'net', height = 170, color = '#0f4c5c' }) {
  const [ref, w] = useWidth();
  const [active, setActive] = useState(null);
  const padL = 44, padR = 12, padT = 16, padB = 26;
  const innerW = Math.max(10, w - padL - padR);
  const innerH = height - padT - padB;
  const vals = data.map((d) => d[valueKey] || 0);
  const hi = niceMax(Math.max(0, ...vals));
  const lo = Math.min(0, ...vals) < 0 ? -niceMax(-Math.min(...vals)) : 0;
  const yOf = (v) => padT + innerH - ((v - lo) / (hi - lo || 1)) * innerH;
  const xOf = (i) => padL + (data.length === 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);
  const pts = data.map((d, i) => `${xOf(i)},${yOf(d[valueKey] || 0)}`).join(' ');
  const area = `${xOf(0)},${yOf(0)} ${pts} ${xOf(data.length - 1)},${yOf(0)}`;
  const gid = `tl-${color.replace('#', '')}`;

  return (
    <div ref={ref} className="chart" onMouseLeave={() => setActive(null)}>
      <svg width={w} height={height} role="img" aria-label="Trend">
        <defs>
          <linearGradient id={gid} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.22" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {[hi, 0, lo].filter((v, i, a) => a.indexOf(v) === i).map((t) => (
          <g key={t}>
            <line x1={padL} x2={w - padR} y1={yOf(t)} y2={yOf(t)} className={t === 0 ? 'chart-zero' : 'chart-grid'} />
            <text x={padL - 8} y={yOf(t) + 4} textAnchor="end" className="chart-axis">{inrCompact(t)}</text>
          </g>
        ))}
        <polygon points={area} fill={`url(#${gid})`} />
        <polyline points={pts} fill="none" stroke={color} strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" className="chart-line" />
        {data.map((d, i) => (
          <g key={d.label + i} onMouseEnter={() => setActive(i)} onClick={() => setActive(active === i ? null : i)} style={{ cursor: 'pointer' }}>
            <rect x={xOf(i) - innerW / data.length / 2} y={padT} width={innerW / data.length} height={innerH} fill="transparent" />
            <circle cx={xOf(i)} cy={yOf(d[valueKey] || 0)} r={active === i ? 5.5 : 3.5} fill="#fff" stroke={(d[valueKey] || 0) < 0 ? '#b5654a' : color} strokeWidth="2.2" />
            <text x={xOf(i)} y={height - 8} textAnchor="middle" className="chart-axis">{d.label}</text>
          </g>
        ))}
      </svg>
      {active !== null && (
        <div className="chart-tip" style={{ left: Math.min(Math.max(xOf(active), 70), w - 70) }}>
          <b>{data[active].tipLabel || data[active].label}</b>
          <span>{inr(data[active][valueKey] || 0, { sign: true })}</span>
        </div>
      )}
    </div>
  );
}

/** Donut with centre total. items: [{ id, label, amount, color }] */
export function Donut({ items, size = 168, thickness = 22, centerLabel, centerValue }) {
  const [active, setActive] = useState(null);
  const total = items.reduce((s, i) => s + i.amount, 0) || 1;
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;
  const act = active !== null ? items[active] : null;
  return (
    <div className="donut" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Category breakdown">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--track)" strokeWidth={thickness} />
        {items.map((it, i) => {
          const len = (it.amount / total) * c;
          const seg = (
            <circle key={it.id} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={it.color}
              strokeWidth={active === i ? thickness + 4 : thickness}
              strokeDasharray={`${Math.max(0, len - 2)} ${c}`} strokeDashoffset={-offset}
              transform={`rotate(-90 ${size / 2} ${size / 2})`} className="donut-seg"
              onMouseEnter={() => setActive(i)} onMouseLeave={() => setActive(null)} onClick={() => setActive(active === i ? null : i)} />
          );
          offset += len;
          return seg;
        })}
      </svg>
      <div className="donut-center">
        <span>{act ? act.label : centerLabel}</span>
        <b>{act ? inr(act.amount) : centerValue}</b>
        {act && <small>{Math.round((act.amount / total) * 100)}%</small>}
      </div>
    </div>
  );
}

/** Horizontal share bars — the most readable category view. */
export function ShareBars({ items, max = 6 }) {
  const top = items.slice(0, max);
  const peak = Math.max(1, ...top.map((i) => i.amount));
  return (
    <div className="share-bars">
      {top.map((it) => (
        <div key={it.id} className="share-row">
          <div className="share-head">
            <span className="share-label"><i style={{ background: it.color }} />{it.label}</span>
            <span className="share-val">{inr(it.amount)} <small>{Math.round(it.share * 100)}%</small></span>
          </div>
          <div className="share-track"><div className="share-fill" style={{ width: `${(it.amount / peak) * 100}%`, background: it.color }} /></div>
        </div>
      ))}
    </div>
  );
}
