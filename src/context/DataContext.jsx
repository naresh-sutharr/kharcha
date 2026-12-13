import React, { createContext, useContext, useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, doc, setDoc, deleteDoc, arrayUnion, updateDoc, FieldPath, deleteField } from 'firebase/firestore';
import { db } from '../utils/firebase';
import { translateToHindi } from '../utils/translate';
import { notifyExpense, notifyReceived } from '../utils/notify';

const DataContext = createContext(null);

export const CATEGORIES = [
  { id: 'food',    label: 'Food',         emoji: '🍔' },
  { id: 'college', label: 'College/Fees', emoji: '🏫' },
  { id: 'books',   label: 'Books',        emoji: '📚' },
  { id: 'rent',    label: 'Rent',         emoji: '🏠' },
  { id: 'travel',  label: 'Travel',       emoji: '🚌' },
  { id: 'medical', label: 'Medical',      emoji: '💊' },
  { id: 'misc',    label: 'Misc',         emoji: '🗂️' },
];

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

export function DataProvider({ children }) {
  const [transactions, setTransactions] = useState([]);
  const [queries, setQueries]           = useState({});
  const [chatReactions, setChatReactions] = useState({}); // { txId: { msgTime: { admin?: '❤️', viewer?: '👍' } } }
  const [loading, setLoading]           = useState(true);

  // ─── Real-time Transactions listener ───────────────────────
  useEffect(() => {
    const q = query(collection(db, 'transactions'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snapshot) => {
      const txs = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      setTransactions(txs);
      setLoading(false);
    }, (err) => {
      console.error('TX listener error:', err);
      setLoading(false);
    });
    return unsub;
  }, []);

  // ─── Real-time Queries listener ────────────────────────────
  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'queries'), (snapshot) => {
      const qs = {};
      const rx = {};
      snapshot.docs.forEach(d => {
        const data = d.data();
        qs[d.id] = data.thread || [];
        if (data.reactions) rx[d.id] = data.reactions;
      });
      setQueries(qs);
      setChatReactions(rx);
    }, (err) => console.error('Queries listener error:', err));
    return unsub;
  }, []);

  // ─── CRUD ──────────────────────────────────────────────────
  async function addTransaction(data) {
    const id = generateId();
    
    // Background translation to not block the UI completely
    let note_hi = '';
    if (data.note) {
      try {
        note_hi = await translateToHindi(data.note);
      } catch(e) {}
    }

    const tx = {
      createdAt: new Date().toISOString(),
      date:      data.date     || new Date().toISOString().split('T')[0],
      time:      data.time     || new Date().toTimeString().slice(0, 5),
      type:      data.type,
      amount:    Number(data.amount),
      category:  data.category || 'misc',
      note:      data.note     || '',
      note_hi,
      receipt:   data.receipt  || null,
    };
    
    await setDoc(doc(db, 'transactions', id), tx);

    // Send push notification to Papa via ntfy.sh
    if (data.type === 'debit')  notifyExpense(data.amount, data.category, data.note);
    if (data.type === 'credit') notifyReceived(data.amount, data.note);
    if (data.type === 'fixed')  notifyExpense(data.amount, data.category, data.note);

    return { id, ...tx };
  }

  async function editTransaction(id, data) {
    const payload = { ...data, amount: Number(data.amount) };
    
    if (data.note !== undefined) {
      if (data.note) {
        try {
          payload.note_hi = await translateToHindi(data.note);
        } catch(e) {
          payload.note_hi = '';
        }
      } else {
        payload.note_hi = '';
      }
    }
    
    await setDoc(doc(db, 'transactions', id), payload, { merge: true });
  }

  async function deleteTransaction(id) {
    await deleteDoc(doc(db, 'transactions', id));
    await deleteDoc(doc(db, 'queries', id));
  }

  // Atomic append: arrayUnion adds the message on the server side, so when Admin and
  // Papa send at the same moment neither message overwrites the other.
  // Message: { from, text, time } plus optional additive fields { image (compressed JPEG data URL), replyTo: { time, from, text } }.
  async function addQuery(txId, from, text, extra = {}) {
    const msg = { from, text: text || '', time: new Date().toISOString() };
    if (extra.image) msg.image = extra.image;
    if (extra.replyTo) msg.replyTo = extra.replyTo;
    await setDoc(doc(db, 'queries', txId), { thread: arrayUnion(msg) }, { merge: true });
    return msg;
  }

  // Reaction on one message, stored beside the thread as queries/{txId}.reactions[msgTime][role].
  // A single-field update: the thread array itself is never rewritten, so no message can be lost.
  async function reactToMessage(txId, msgTime, role, emoji) {
    await updateDoc(doc(db, 'queries', txId), new FieldPath('reactions', msgTime, role), emoji || deleteField());
  }

  function getMonthTransactions(year, month) {
    return transactions.filter(t => {
      const d = new Date(t.date);
      return d.getFullYear() === year && d.getMonth() === month;
    });
  }

  function getCarryOverBalance(year, month) {
    const pastTxs = transactions.filter(t => {
      const d = new Date(t.date);
      if (d.getFullYear() < year) return true;
      if (d.getFullYear() === year && d.getMonth() < month) return true;
      return false;
    });
    const { received, spent } = getStats(pastTxs);
    return received - spent;
  }

  function getStats(txList) {
    const received = txList.filter(t => t.type === 'credit').reduce((s, t) => s + t.amount, 0);
    const spent    = txList.filter(t => t.type === 'debit').reduce((s,  t) => s + t.amount, 0);
    const fixed    = txList.filter(t => t.type === 'fixed').reduce((s,  t) => s + t.amount, 0);
    return { received, spent, fixed, balance: received - spent };
  }

  async function clearAllData() {
    for (const t of transactions) await deleteDoc(doc(db, 'transactions', t.id));
    for (const id of Object.keys(queries)) await deleteDoc(doc(db, 'queries', id));
  }

  // ─── Never block — render immediately, data streams in ──────
  return (
    <DataContext.Provider value={{
      transactions, queries, chatReactions, loading, reactToMessage,
      addTransaction, editTransaction, deleteTransaction,
      addQuery, getMonthTransactions, getCarryOverBalance, getStats, clearAllData, CATEGORIES,
    }}>
      {children}
    </DataContext.Provider>
  );
}

export const useData = () => useContext(DataContext);
