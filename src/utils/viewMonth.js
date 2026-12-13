import { useSyncExternalStore, useMemo } from 'react';

// Month the Papa screens are showing (shared by Ghar and Hisab). Kept in memory only.
const now = new Date();
let state = { y: now.getFullYear(), m: now.getMonth() };
const subs = new Set();
const emit = () => subs.forEach((f) => f());

export function setViewMonth(next) {
  const v = typeof next === 'function' ? next(state) : next;
  if (v.y === state.y && v.m === state.m) return;
  state = { y: v.y, m: v.m };
  emit();
}
export function shiftViewMonth(delta) {
  setViewMonth((c) => {
    const d = new Date(c.y, c.m + delta, 1);
    return { y: d.getFullYear(), m: d.getMonth() };
  });
}
export function useViewMonth() {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => state);
}

/** Every month from the first entry up to this month (oldest → newest). */
export function useMonthList(transactions) {
  return useMemo(() => {
    const today = new Date();
    let first = new Date(today.getFullYear(), today.getMonth(), 1);
    for (const t of transactions) {
      if (!t.date) continue;
      const d = new Date(t.date.slice(0, 7) + '-01T00:00:00');
      if (!Number.isNaN(d) && d < first) first = d;
    }
    const out = [];
    for (let d = new Date(first); d <= today; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) out.push({ y: d.getFullYear(), m: d.getMonth() });
    return out;
  }, [transactions]);
}
