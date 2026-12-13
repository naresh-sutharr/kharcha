import React, { memo } from 'react';
import { MessageCircle, Receipt } from 'lucide-react';
import { CATEGORIES } from '../../context/DataContext';
import { useLang } from '../../context/LanguageContext';
import { CatIcon } from './ui';
import { prettyDate } from '../../utils/finance';

function TransactionCard({ tx, queries = [], unreadCount = 0, onTap, onFlag, isViewer, showDate = true }) {
  const { lang, t } = useLang();
  const cat = CATEGORIES.find(c => c.id === tx.category) || CATEGORIES[CATEGORIES.length - 1];
  const isCredit = tx.type === 'credit';
  const isFixed = tx.type === 'fixed';
  const hasQuery = queries.length > 0;
  const hasUnread = unreadCount > 0;

  const displayNote = lang === 'hi' && tx.note_hi ? tx.note_hi : tx.note;
  const title = isCredit ? t(isViewer ? 'Money you sent' : 'Received from Papa') : (displayNote || t(cat.label));
  const tag = isCredit ? (cat.label !== 'Misc' ? t(cat.label) : t(isViewer ? 'Mila' : 'Credit')) : isFixed ? `${t(cat.label)} · ${t('Fixed')}` : t(cat.label);

  return (
    <div
      className={`tx-card ${tx.type}`}
      onClick={() => onTap && onTap(tx)}
      role="button"
      tabIndex={0}
      onKeyDown={e => { if (e.key === 'Enter' && onTap) onTap(tx); }}
    >
      <CatIcon category={tx.category} type={tx.type} size={40} />

      <div className="tx-info">
        <div className="tx-title">{title}</div>
        <div className="tx-meta">
          {showDate && <span>{prettyDate(tx.date, lang, { day: 'numeric', month: 'short' })}{tx.time ? ` · ${tx.time}` : ''}</span>}
          <span className={`tx-tag ${tx.type}`}>{tag}</span>
          {tx.receipt && <Receipt size={12} aria-label="Has receipt" style={{ color: 'var(--teal)' }} />}
        </div>
      </div>

      <div className="tx-side">
        <span className={`tx-amount ${tx.type}`}>
          {isCredit ? '+' : '−'}₹{Number(tx.amount).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
        </span>
        {isViewer ? (
          onFlag && (
            <button
              type="button"
              className="tx-ask"
              style={hasUnread ? { background: 'var(--expense-bg)', color: 'var(--expense)', borderColor: 'var(--expense-bdr)' } : undefined}
              onClick={e => { e.stopPropagation(); onFlag(tx); }}
            >
              <MessageCircle size={12} /> {hasUnread ? `${unreadCount} ${t('new')}` : (hasQuery ? queries.length : t('Ask'))}
            </button>
          )
        ) : hasQuery && (
          <span className="tx-qstate" title={hasUnread ? 'Unread message' : 'Read'}>
            <i style={{ background: hasUnread ? '#d6634a' : 'var(--income)' }} />
            {hasUnread ? unreadCount : queries.length}
          </span>
        )}
      </div>
    </div>
  );
}

export default memo(TransactionCard);
