import React, { useState } from 'react';
import { useBackHandler } from '../../utils/backStack';
import { X, Receipt, Pencil, Trash2, MessageCircle } from 'lucide-react';
import { formatCurrency, formatDate } from '../../utils/export';
import { CATEGORIES } from '../../context/DataContext';
import { useLang } from '../../context/LanguageContext';
import { CatIcon } from './ui';

// onEdit / onDelete are only passed by Admin screens. The viewer never receives them.
export default function ReceiptModal({ tx, onClose, onEdit, onDelete, onMessage, messageLabel }) {
  const { lang, t } = useLang();
  useBackHandler(true, onClose);
  const [confirm, setConfirm] = useState(false);
  if (!tx) return null;
  const cat = CATEGORIES.find(c => c.id === tx.category) || CATEGORIES[CATEGORIES.length - 1];
  const isCredit = tx.type === 'credit';
  const typeLabel = isCredit ? t(onEdit ? 'Received from Papa' : 'Money you sent') : tx.type === 'fixed' ? t('Fixed (Rent/Fees)') : t('Expense');
  const note = lang === 'hi' && tx.note_hi ? tx.note_hi : tx.note;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={t('Transaction Details')}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <h3 style={{ fontWeight: 700, fontSize: 16 }}>{t('Transaction Details')}</h3>
          <button className="btn-icon" onClick={onClose} aria-label="Close"><X size={17} /></button>
        </div>

        <div style={{ textAlign: 'center', padding: '18px 0 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
            <CatIcon category={tx.category} type={tx.type} size={52} />
          </div>
          <div className="num" style={{ fontSize: 34, fontWeight: 700, color: isCredit ? 'var(--income)' : tx.type === 'fixed' ? 'var(--fixed)' : 'var(--t1)' }}>
            {isCredit ? '+' : '−'}{formatCurrency(tx.amount)}
          </div>
          <div style={{ fontSize: 13, color: 'var(--t3)', marginTop: 4, fontWeight: 600 }}>{typeLabel}</div>
        </div>

        <div style={{ background: 'var(--surface-2)', border: '1px solid var(--border-2)', borderRadius: 14, padding: '4px 14px' }}>
          {[
            [t('Category'), t(cat.label)],
            [t('Date'), formatDate(tx.date)],
            [t('Time'), tx.time || '—'],
            [t('Note'), note || '—'],
          ].map(([k, v], i) => (
            <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: 16, padding: '11px 0', borderTop: i ? '1px solid var(--border-2)' : 'none' }}>
              <span style={{ fontSize: 13, color: 'var(--t3)', fontWeight: 500 }}>{k}</span>
              <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--t1)', textAlign: 'right', wordBreak: 'break-word' }}>{v}</span>
            </div>
          ))}
        </div>

        {tx.receipt && (
          <div style={{ marginTop: 14 }}>
            <p style={{ fontSize: 12.5, color: 'var(--t3)', fontWeight: 600, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Receipt size={14} /> {t('Receipt')}
            </p>
            <img src={tx.receipt} alt="Receipt" className="receipt-img" />
          </div>
        )}

        {onMessage && (
          <button className="btn btn-primary btn-full" style={{ marginTop: 16, height: 50 }} onClick={() => { onMessage(tx); onClose(); }}>
            <MessageCircle size={17} /> {messageLabel || t('Message')}
          </button>
        )}

        {(onEdit || onDelete) && (
          <div style={{ display: 'flex', gap: 8, marginTop: 18 }}>
            {onEdit && (
              <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => { onEdit(tx); onClose(); }}>
                <Pencil size={15} /> {t('Edit')}
              </button>
            )}
            {onDelete && (
              <button className="btn btn-danger" style={{ flex: 1 }}
                onClick={() => { if (confirm) { onDelete(tx); onClose(); } else setConfirm(true); }}>
                <Trash2 size={15} /> {confirm ? t('Tap again to delete') : t('Delete')}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
