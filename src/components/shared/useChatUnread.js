import { useEffect, useMemo, useState } from 'react';
import { useData } from '../../context/DataContext';
import { getSeen, unreadIn } from '../../utils/chatSeen';
import { todayKey } from '../../utils/finance';

/** Visible conversations for a role. Papa only sees threads on current-month entries. */
export function useConversations(role) {
  const { transactions, queries } = useData();
  return useMemo(() => {
    const month = todayKey().slice(0, 7);
    return transactions
      .filter((t) => (queries[t.id] || []).length > 0)
      .filter((t) => role === 'admin' || (t.date || '').startsWith(month))
      .map((tx) => {
        const thread = queries[tx.id] || [];
        const last = thread.reduce((a, m) => (!a || m.time > a.time ? m : a), null);
        return { tx, thread, last };
      })
      .sort((a, b) => (b.last?.time || '').localeCompare(a.last?.time || ''));
  }, [transactions, queries, role]);
}

/** Unread counts per transaction for this device; re-renders when a thread is opened. */
export function useChatUnread(role) {
  const convs = useConversations(role);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const on = () => setTick((n) => n + 1);
    window.addEventListener('hk-chat-seen', on);
    return () => window.removeEventListener('hk-chat-seen', on);
  }, []);
  return useMemo(() => {
    const seen = getSeen(role);
    const byTx = {};
    let total = 0;
    for (const c of convs) {
      const n = unreadIn(c.thread, role, seen[c.tx.id]);
      if (n) { byTx[c.tx.id] = n; total += n; }
    }
    return { total, byTx, convs };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [convs, role, tick]);
}
