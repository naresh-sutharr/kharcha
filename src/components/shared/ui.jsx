import React, { useEffect, useRef, useState } from 'react';
import {
  Utensils, GraduationCap, BookOpen, House, Bus, Pill, Shapes, ArrowDownLeft,
  ChevronLeft, ChevronRight, Inbox,
} from 'lucide-react';

// ── Motion preference ───────────────────────────────────────────
const mq = typeof window !== 'undefined' && window.matchMedia
  ? window.matchMedia('(prefers-reduced-motion: reduce)')
  : null;
export function prefersReducedMotion() {
  return !!mq?.matches;
}

// ── Animated money counter ──────────────────────────────────────
// Shows the real value immediately when motion is reduced, and animates
// from the previously shown value (not from zero) on updates.
export function Money({ value, className, sign = false, duration = 550 }) {
  const v = Math.round(Number(value) || 0);
  const [shown, setShown] = useState(() => (prefersReducedMotion() ? v : Math.round(v * 0.6)));
  const fromRef = useRef(shown);
  useEffect(() => {
    if (prefersReducedMotion()) { setShown(v); fromRef.current = v; return undefined; }
    const from = fromRef.current;
    if (from === v) return undefined;
    let raf; let start;
    const step = (ts) => {
      if (start === undefined) start = ts;
      const p = Math.min((ts - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      const cur = Math.round(from + (v - from) * eased);
      fromRef.current = cur;
      setShown(cur);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [v, duration]);
  const abs = Math.abs(shown).toLocaleString('en-IN');
  const prefix = sign ? (v < 0 ? '−' : '+') : (shown < 0 ? '−' : '');
  return <span className={className} aria-label={`₹${v.toLocaleString('en-IN')}`}>{prefix}₹{abs}</span>;
}

// ── Category metadata (icon + tone) ─────────────────────────────
export const CAT_META = {
  food:    { Icon: Utensils,      tone: '#c47a2c', emoji: '🍛', bg: ['#fff1d6', '#ffd59a'] },
  college: { Icon: GraduationCap, tone: '#3b5b8f', emoji: '🎓', bg: ['#e3ecff', '#b9ccf5'] },
  books:   { Icon: BookOpen,      tone: '#6b5aa6', emoji: '📚', bg: ['#efe8ff', '#d3c4f5'] },
  rent:    { Icon: House,         tone: '#2f6f86', emoji: '🏠', bg: ['#dff3f7', '#a9dbe6'] },
  travel:  { Icon: Bus,           tone: '#2f7f6f', emoji: '🛵', bg: ['#dcf5ec', '#a6e2cb'] },
  medical: { Icon: Pill,          tone: '#b04a5a', emoji: '💊', bg: ['#ffe4e8', '#f7b9c3'] },
  misc:    { Icon: Shapes,        tone: '#7a7f8c', emoji: '🛍️', bg: ['#f3eefe', '#dcd0f7'] },
  credit:  { Icon: ArrowDownLeft, tone: '#1f7a55', emoji: '💰', bg: ['#dff6e8', '#a8e3c1'] },
  fixed:   { Icon: House,         tone: '#2f6f86', emoji: '🏡', bg: ['#e2eefb', '#b5cfee'] },
};
export const CHART_TONES = ['#0f4c5c', '#c9a24d', '#2f855a', '#b5654a', '#5b6fa8', '#8a6db3', '#7a8794'];

export function CatIcon({ category, type, size = 40 }) {
  const meta = type === 'credit' ? CAT_META.credit
    : type === 'fixed' && (category === 'misc' || !CAT_META[category]) ? CAT_META.fixed
    : (CAT_META[category] || CAT_META.misc);
  // Colourful emoji badge (reads like a little picture), on a soft gradient tile.
  return (
    <span className="cat-icon emo" aria-hidden="true"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.5), background: `linear-gradient(145deg, ${meta.bg[0]}, ${meta.bg[1]})` }}>
      <span>{meta.emoji}</span>
    </span>
  );
}

// ── Building blocks ─────────────────────────────────────────────
export function Skeleton({ h = 16, w = '100%', r = 10, style }) {
  return <span className="skeleton" style={{ display: 'block', height: h, width: w, borderRadius: r, ...style }} />;
}

export function EmptyState({ icon: Icon = Inbox, title, text, action }) {
  return (
    <div className="empty-state">
      <span className="empty-state-icon"><Icon size={22} /></span>
      <p className="empty-state-title">{title}</p>
      {text && <p className="empty-state-text">{text}</p>}
      {action}
    </div>
  );
}

export function Segmented({ options, value, onChange, size = 'md', ariaLabel }) {
  return (
    <div className={`segmented segmented-${size}`} role="tablist" aria-label={ariaLabel}>
      {options.map(([v, label]) => (
        <button key={v} type="button" role="tab" aria-selected={value === v}
          className={value === v ? 'on' : ''} onClick={() => onChange(v)}>
          {label}
        </button>
      ))}
    </div>
  );
}

export function Stepper({ label, onPrev, onNext, nextDisabled, className = '' }) {
  return (
    <div className={`stepper ${className}`}>
      <button type="button" onClick={onPrev} aria-label="Previous"><ChevronLeft size={17} /></button>
      <span>{label}</span>
      <button type="button" onClick={onNext} disabled={nextDisabled} aria-label="Next"><ChevronRight size={17} /></button>
    </div>
  );
}

export function Delta({ pct, invert = false, suffix }) {
  if (pct === null || pct === undefined || !isFinite(pct)) return null;
  const up = pct > 0;
  const good = invert ? !up : up;
  return (
    <span className={`delta ${Math.abs(pct) < 0.5 ? 'flat' : good ? 'good' : 'bad'}`}>
      {up ? '↑' : pct < 0 ? '↓' : '•'} {Math.abs(pct).toFixed(0)}%{suffix ? ` ${suffix}` : ''}
    </span>
  );
}

/** Measures an element's width (for crisp, non-distorted SVG charts). */
export function useWidth(initial = 320) {
  const ref = useRef(null);
  const [w, setW] = useState(initial);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(([e]) => setW(Math.max(200, Math.floor(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}
