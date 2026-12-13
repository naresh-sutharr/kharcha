// Device-local "last seen" markers for chat threads.
// Stored only in this browser (no Firestore schema change). Once a thread is
// opened its unread dot disappears and never comes back for those messages on
// this device. Cross-device read receipts need approved Firestore fields.
import { storage } from './storage';

const key = (role) => `chat_seen_${role}`;
let cache = {};

export function getSeen(role) {
  if (!cache[role]) cache[role] = storage.get(key(role), {});
  return cache[role];
}

export function markSeen(role, txId, time) {
  if (!time) return;
  const seen = getSeen(role);
  if (seen[txId] && seen[txId] >= time) return;
  cache[role] = { ...seen, [txId]: time };
  storage.set(key(role), cache[role]);
  window.dispatchEvent(new CustomEvent('hk-chat-seen'));
}

/** Messages from the other person newer than both my last-seen marker and my own last message. */
export function unreadIn(thread = [], role, seenTime) {
  const me = role === 'admin' ? 'admin' : 'viewer';
  let boundary = seenTime || '';
  for (const m of thread) if (m.from === me && m.time > boundary) boundary = m.time;
  return thread.filter((m) => m.from !== me && m.time > boundary).length;
}
