import React, { useState, useRef } from 'react';
import { useBackHandler } from '../../utils/backStack';
import { useData, CATEGORIES } from '../../context/DataContext';
import { X, Camera, Trash2, ArrowUpRight, ArrowDownLeft, House } from 'lucide-react';
import { translateToHindi } from '../../utils/translate';
import { toast } from '../shared/toast';

const MAX_RECEIPT_SIZE = 500 * 1024; // 500KB

export default function AddEntryDrawer({ onClose, editTx, defaultType }) {
  const { addTransaction, editTransaction } = useData();
  useBackHandler(true, onClose);
  const [type, setType] = useState(editTx?.type || defaultType || 'debit');
  const [amount, setAmount] = useState(editTx?.amount?.toString() || '');
  const [category, setCategory] = useState(editTx?.category || 'food');
  const [note, setNote] = useState(editTx?.note || '');
  const [date, setDate] = useState(editTx?.date || new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState(editTx?.time || new Date().toTimeString().slice(0, 5));
  const [receipt, setReceipt] = useState(editTx?.receipt || null);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const fileRef = useRef();

  function handleReceipt(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_RECEIPT_SIZE) { setError('Receipt image too large (max 500KB)'); return; }
    const reader = new FileReader();
    reader.onload = ev => setReceipt(ev.target.result);
    reader.readAsDataURL(file);
  }

  async function handleSave() {
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) { setError('Please enter a valid amount'); return; }
    
    setIsSaving(true);
    let finalNote = note;
    if (finalNote && finalNote.trim()) {
      finalNote = await translateToHindi(finalNote);
    }

    const data = { type, amount: Number(amount), category: type === 'credit' ? 'misc' : category, note: finalNote, date, time, receipt };
    if (editTx) editTransaction(editTx.id, data);
    else addTransaction(data);
    
    setIsSaving(false);
    toast(editTx ? 'Entry updated' : 'Entry added', { sub: `₹${Number(amount).toLocaleString('en-IN')} · synced to Papa's phone` });
    onClose();
  }


  const TYPES = [
    ['debit', 'Expense', ArrowUpRight, 'var(--expense)'],
    ['credit', 'Received', ArrowDownLeft, 'var(--income)'],
    ['fixed', 'Fixed', House, 'var(--fixed)'],
  ];

  return (
    <div className="overlay" onClick={onClose}>
      <div className="drawer" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={editTx ? 'Edit Entry' : 'New Entry'}>
        <div className="drawer-handle" />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
          <div>
            <h2 className="drawer-title">{editTx ? 'Edit Entry' : 'New Entry'}</h2>
            <p style={{ fontSize: 12.5, color: 'var(--t3)', marginTop: 2 }}>Synced instantly to all devices</p>
          </div>
          <button className="btn-icon" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>

        {/* Type Toggle */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 18 }}>
          {TYPES.map(([tp, label, Icon, color]) => {
            const on = type === tp;
            return (
              <button key={tp} type="button" onClick={() => setType(tp)} aria-pressed={on} style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
                padding: '12px 4px', borderRadius: 14, cursor: 'pointer', fontSize: 12.5, fontWeight: 700,
                background: on ? color : 'var(--surface)',
                color: on ? '#fff' : 'var(--t2)',
                border: `1px solid ${on ? color : 'var(--border)'}`,
                boxShadow: on ? '0 8px 18px rgba(11,29,44,0.16)' : 'none',
                transition: 'all 0.2s',
              }}>
                <Icon size={17} /> {label}
              </button>
            );
          })}
        </div>

        {/* Amount */}
        <div className="input-group" style={{ marginBottom: 16 }}>
          <label htmlFor="hk-amount">Amount (₹)</label>
          <div style={{ position: 'relative' }}>
            <span className="num" style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', fontSize: 24, fontWeight: 600, color: 'var(--t4)' }}>₹</span>
            <input id="hk-amount" className="input num" type="number" placeholder="0" value={amount} onChange={e => setAmount(e.target.value)} inputMode="decimal" style={{ fontSize: 26, fontWeight: 700, paddingLeft: 40, height: 58 }} autoFocus={!editTx} />
          </div>
        </div>

        {/* Category (debit and fixed only) */}
        {(type === 'debit' || type === 'fixed') && (
          <div style={{ marginBottom: 16 }}>
            <span className="field-label" style={{ display: 'block', marginBottom: 8 }}>Category</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {CATEGORIES.map(c => (
                <button key={c.id} type="button" className={`chip ${category === c.id ? 'active' : ''}`} onClick={() => setCategory(c.id)}>
                  {c.emoji} {c.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Note */}
        <div className="input-group" style={{ marginBottom: 16 }}>
          <label htmlFor="hk-note">Note / Description</label>
          <textarea id="hk-note" className="input" placeholder="What was this for?" value={note} onChange={e => setNote(e.target.value)} rows={2} />
        </div>

        {/* Date + Time */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
          <div className="input-group">
            <label htmlFor="hk-date">Date</label>
            <input id="hk-date" className="input" type="date" value={date} onChange={e => setDate(e.target.value)} />
          </div>
          <div className="input-group">
            <label htmlFor="hk-time">Time</label>
            <input id="hk-time" className="input" type="time" value={time} onChange={e => setTime(e.target.value)} />
          </div>
        </div>

        {/* Receipt Upload */}
        <div style={{ marginBottom: 20 }}>
          <span className="field-label" style={{ display: 'block', marginBottom: 8 }}>Receipt / Bill (optional)</span>
          {receipt ? (
            <div style={{ position: 'relative' }}>
              <img src={receipt} alt="Receipt" className="receipt-img" />
              <button className="btn-icon" onClick={() => setReceipt(null)} aria-label="Remove receipt" style={{ position: 'absolute', top: 8, right: 8, background: 'var(--expense)', color: '#fff', border: 'none' }}>
                <Trash2 size={14} />
              </button>
            </div>
          ) : (
            <button type="button" className="btn btn-ghost w-full" onClick={() => fileRef.current?.click()} style={{ borderStyle: 'dashed' }}>
              <Camera size={16} /> Attach Receipt
            </button>
          )}
          <input ref={fileRef} type="file" accept="image/*" onChange={handleReceipt} style={{ display: 'none' }} />
        </div>

        {error && <p style={{ color: 'var(--expense)', fontSize: 13, marginBottom: 12, fontWeight: 600 }}>{error}</p>}

        <button className="btn btn-primary btn-full" onClick={handleSave} disabled={isSaving} style={{ fontSize: 15.5, height: 52 }}>
          {isSaving ? 'Translating & Saving...' : (editTx ? 'Save Changes' : 'Add Entry ✓')}
        </button>
      </div>
    </div>
  );
}
