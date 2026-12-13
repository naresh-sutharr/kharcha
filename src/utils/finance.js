// ─────────────────────────────────────────────────────────────────
//  Pure, read-only finance helpers for analytics & reports.
//  They never write data. Headline balances keep using the
//  existing DataContext functions (getStats / getCarryOverBalance)
//  so the original calculations stay the single source of truth.
//
//  Transaction types (existing schema):
//    credit → money received   debit → expense   fixed → rent/fees
//  Same rule as getStats: balance = received − spent; fixed is
//  tracked separately and never reduces the balance.
// ─────────────────────────────────────────────────────────────────

export const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const MONTHS_SHORT_HI = ['जन', 'फ़र', 'मार्च', 'अप्रै', 'मई', 'जून', 'जुला', 'अग', 'सित', 'अक्टू', 'नव', 'दिस'];

const pad = (n) => String(n).padStart(2, '0');

/** Local calendar date → 'YYYY-MM-DD' (same format as tx.date). */
export function toKey(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export function fromKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}
export const todayKey = () => toKey(new Date());

export function addDays(key, n) {
  const d = fromKey(key);
  d.setDate(d.getDate() + n);
  return toKey(d);
}
export function daysBetween(fromK, toK) {
  return Math.round((fromKey(toK) - fromKey(fromK)) / 86400000) + 1;
}

/** Sum by type — identical rules to DataContext.getStats. */
export function sumStats(list) {
  let received = 0, spent = 0, fixed = 0;
  for (const t of list) {
    if (t.type === 'credit') received += t.amount;
    else if (t.type === 'debit') spent += t.amount;
    else if (t.type === 'fixed') fixed += t.amount;
  }
  return { received, spent, fixed, balance: received - spent, count: list.length };
}

export function inRange(list, from, to) {
  return list.filter((t) => t.date >= from && t.date <= to);
}

// ── Periods ─────────────────────────────────────────────────────
//  kind: 'day' | 'week' | 'month' | 'year' | 'custom'
//  anchor: a date key inside the period (for day/week/month/year)
export function periodRange(kind, anchor, custom) {
  const a = fromKey(anchor);
  if (kind === 'day') return { from: anchor, to: anchor };
  if (kind === 'week') {
    const dow = (a.getDay() + 6) % 7; // Monday = 0
    const from = addDays(anchor, -dow);
    return { from, to: addDays(from, 6) };
  }
  if (kind === 'month') {
    const from = toKey(new Date(a.getFullYear(), a.getMonth(), 1));
    const to = toKey(new Date(a.getFullYear(), a.getMonth() + 1, 0));
    return { from, to };
  }
  if (kind === 'year') return { from: `${a.getFullYear()}-01-01`, to: `${a.getFullYear()}-12-31` };
  return { from: custom?.from || anchor, to: custom?.to || anchor };
}

/** The equally long period immediately before (calendar-aligned for month/year). */
export function previousRange(kind, range) {
  if (kind === 'month') return periodRange('month', addDays(range.from, -1));
  if (kind === 'year') return periodRange('year', addDays(range.from, -1));
  const len = daysBetween(range.from, range.to);
  return { from: addDays(range.from, -len), to: addDays(range.from, -1) };
}

/** Shift a period's anchor backwards / forwards by one unit. */
export function shiftAnchor(kind, anchor, dir) {
  const a = fromKey(anchor);
  if (kind === 'day') return addDays(anchor, dir);
  if (kind === 'week') return addDays(anchor, 7 * dir);
  if (kind === 'month') return toKey(new Date(a.getFullYear(), a.getMonth() + dir, 1));
  if (kind === 'year') return toKey(new Date(a.getFullYear() + dir, 0, 1));
  return anchor;
}

// ── Series ──────────────────────────────────────────────────────
/** Last `n` calendar months ending at (year, month), oldest first. */
export function monthlySeries(transactions, year, month, n = 6) {
  const buckets = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(year, month - i, 1);
    buckets.push({ key: `${d.getFullYear()}-${pad(d.getMonth() + 1)}`, year: d.getFullYear(), month: d.getMonth(), received: 0, spent: 0, fixed: 0 });
  }
  const index = new Map(buckets.map((b) => [b.key, b]));
  for (const t of transactions) {
    const b = index.get(t.date?.slice(0, 7));
    if (!b) continue;
    if (t.type === 'credit') b.received += t.amount;
    else if (t.type === 'debit') b.spent += t.amount;
    else if (t.type === 'fixed') b.fixed += t.amount;
  }
  return buckets.map((b) => ({ ...b, net: b.received - b.spent }));
}

/** Split a range into sub-buckets suited to its length (days, weeks or months). */
export function rangeSeries(list, from, to) {
  const len = daysBetween(from, to);
  const buckets = [];
  if (len <= 31) {
    for (let k = from; k <= to; k = addDays(k, 1)) buckets.push({ from: k, to: k, label: String(fromKey(k).getDate()) });
  } else if (len <= 120) {
    for (let k = from; k <= to; k = addDays(k, 7)) {
      const end = addDays(k, 6) > to ? to : addDays(k, 6);
      const d = fromKey(k);
      buckets.push({ from: k, to: end, label: `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}` });
    }
  } else {
    let d = fromKey(from);
    d = new Date(d.getFullYear(), d.getMonth(), 1);
    while (toKey(d) <= to) {
      const s = toKey(d) < from ? from : toKey(d);
      const eD = toKey(new Date(d.getFullYear(), d.getMonth() + 1, 0));
      buckets.push({ from: s, to: eD > to ? to : eD, label: MONTHS_SHORT[d.getMonth()], month: d.getMonth() });
      d = new Date(d.getFullYear(), d.getMonth() + 1, 1);
    }
  }
  return buckets.map((b) => ({ ...b, ...sumStats(inRange(list, b.from, b.to)) }));
}

export function categoryBreakdown(list, types = ['debit']) {
  const map = new Map();
  let total = 0;
  for (const t of list) {
    if (!types.includes(t.type)) continue;
    const id = t.category || 'misc';
    map.set(id, (map.get(id) || 0) + t.amount);
    total += t.amount;
  }
  return [...map.entries()]
    .map(([id, amount]) => ({ id, amount, share: total ? amount / total : 0 }))
    .sort((a, b) => b.amount - a.amount);
}

function median(nums) {
  if (!nums.length) return 0;
  const s = [...nums].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/**
 * Rule-based (not AI) observations for a period. Every number is derived
 * directly from the period's transactions.
 */
export function periodInsights(all, range, prevRange) {
  const list = inRange(all, range.from, range.to);
  const prev = inRange(all, prevRange.from, prevRange.to);
  const s = sumStats(list);
  const p = sumStats(prev);
  const debits = list.filter((t) => t.type === 'debit');

  const today = todayKey();
  const effectiveTo = range.to > today ? today : range.to;
  const daysElapsed = range.from > today ? 0 : daysBetween(range.from, effectiveTo);
  const totalDays = daysBetween(range.from, range.to);
  const avgDaily = daysElapsed > 0 ? s.spent / daysElapsed : 0;
  const isOngoing = range.from <= today && range.to > today;
  const projection = isOngoing ? Math.round(avgDaily * totalDays) : null;

  // "Larger than usual": > 3× the median expense of the trailing 90 days (min ₹500)
  const histFrom = addDays(range.to, -90);
  const hist = inRange(all, histFrom, range.to).filter((t) => t.type === 'debit').map((t) => t.amount);
  const threshold = Math.max(median(hist) * 3, 500);
  const unusual = debits.filter((t) => t.amount >= threshold).sort((a, b) => b.amount - a.amount).slice(0, 3);

  const largest = debits.reduce((m, t) => (!m || t.amount > m.amount ? t : m), null);
  const cats = categoryBreakdown(list);
  const spentChange = p.spent > 0 ? ((s.spent - p.spent) / p.spent) * 100 : null;
  const receivedChange = p.received > 0 ? ((s.received - p.received) / p.received) * 100 : null;
  const savingsRate = s.received > 0 ? ((s.received - s.spent) / s.received) * 100 : null;

  return { stats: s, prev: p, list, debits, avgDaily, projection, daysElapsed, totalDays, unusual, threshold, largest, cats, spentChange, receivedChange, savingsRate };
}

// ── Formatting ──────────────────────────────────────────────────
export function inr(n, { sign = false } = {}) {
  const v = Math.round(Number(n) || 0);
  const s = Math.abs(v).toLocaleString('en-IN');
  if (sign) return `${v < 0 ? '−' : '+'}₹${s}`;
  return `${v < 0 ? '−' : ''}₹${s}`;
}
export function inrCompact(n) {
  const v = Math.abs(Number(n) || 0);
  const sign = n < 0 ? '−' : '';
  if (v >= 1e7) return `${sign}₹${(v / 1e7).toFixed(1).replace(/\.0$/, '')}Cr`;
  if (v >= 1e5) return `${sign}₹${(v / 1e5).toFixed(1).replace(/\.0$/, '')}L`;
  if (v >= 1e3) return `${sign}₹${(v / 1e3).toFixed(1).replace(/\.0$/, '')}k`;
  return `${sign}₹${Math.round(v)}`;
}
export function prettyDate(key, lang = 'en', opts = { day: 'numeric', month: 'short', year: 'numeric' }) {
  return fromKey(key).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', opts);
}
export function rangeLabel(range, lang = 'en') {
  if (range.from === range.to) return prettyDate(range.from, lang);
  const sameYear = range.from.slice(0, 4) === range.to.slice(0, 4);
  const a = prettyDate(range.from, lang, sameYear ? { day: 'numeric', month: 'short' } : undefined);
  return `${a} – ${prettyDate(range.to, lang)}`;
}

// ── Export ──────────────────────────────────────────────────────
export function toCSV(list, catLabel) {
  const head = ['Date', 'Time', 'Type', 'Category', 'Note', 'Note (Hindi)', 'Amount (INR)'];
  const typeName = { credit: 'Received', debit: 'Expense', fixed: 'Fixed (Rent/Fees)' };
  const esc = (v) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const rows = list.map((t) => [t.date, t.time || '', typeName[t.type] || t.type, catLabel(t.category), t.note || '', t.note_hi || '', t.amount]);
  return '﻿' + [head, ...rows].map((r) => r.map(esc).join(',')).join('\r\n');
}

export function downloadText(filename, text, mime = 'text/csv;charset=utf-8') {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ── Recurring payment reminders (derived — no stored data) ──────
// A fixed payment counts as recurring when the same amount was paid in at
// least 3 of the 4 months before the target month. Status for the target
// month: paid (same amount recorded), due (date not passed), late (3+ days past).
export function recurringPayments(transactions, year, month) {
  const fixed = transactions.filter((t) => t.type === 'fixed' && t.date);
  const prevMonths = [];
  for (let i = 1; i <= 4; i++) {
    const d = new Date(year, month - i, 1);
    prevMonths.push(`${d.getFullYear()}-${pad(d.getMonth() + 1)}`);
  }
  const target = `${year}-${pad(month + 1)}`;
  const groups = new Map();
  for (const t of fixed) {
    const mk = t.date.slice(0, 7);
    if (!prevMonths.includes(mk)) continue;
    const g = groups.get(t.amount) || { amount: t.amount, months: new Set(), days: [], cats: {} };
    g.months.add(mk);
    g.days.push(Number(t.date.slice(8, 10)));
    g.cats[t.category] = (g.cats[t.category] || 0) + 1;
    groups.set(t.amount, g);
  }
  const today = todayKey();
  const out = [];
  for (const g of groups.values()) {
    if (g.months.size < 3) continue;
    const day = Math.round(median(g.days));
    const category = Object.entries(g.cats).sort((a, b) => b[1] - a[1])[0][0];
    const lastDay = new Date(year, month + 1, 0).getDate();
    const dueKey = `${target}-${pad(Math.min(day, lastDay))}`;
    const paidTx = fixed.find((t) => t.date.startsWith(target) && t.amount === g.amount);
    let status = 'due';
    if (paidTx) status = 'paid';
    else if (today > addDays(dueKey, 3)) status = 'late';
    out.push({ amount: g.amount, category, day, dueKey, status, paidTx, months: g.months.size });
  }
  return out.sort((a, b) => a.day - b.day);
}
