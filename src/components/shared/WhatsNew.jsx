import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { CalendarRange, MessageCircleHeart, WifiOff, Sparkles as Spark, Image as ImageIcon } from 'lucide-react';
import { useLang } from '../../context/LanguageContext';

const VERSION = '2026.12.14';
const KEY = 'hk-whatsnew-seen';

/** One-time "what's new" card after an update (stored per device). */
export default function WhatsNew({ role }) {
  const { t } = useLang();
  const [open, setOpen] = useState(() => { try { return localStorage.getItem(KEY) !== VERSION; } catch { return false; } });
  if (!open) return null;
  const close = () => { try { localStorage.setItem(KEY, VERSION); } catch { /* ignore */ } setOpen(false); };
  const items = [
    [Spark, t('A fresh new look with animations')],
    [CalendarRange, role === 'admin' ? t('Papa can now switch months and see old hisab') : t('Change the month to see old hisab')],
    [MessageCircleHeart, t('React to messages — double-tap for ❤️, swipe to reply')],
    [ImageIcon, t('Send photos in chat')],
    [WifiOff, t('Works without internet — shows your saved data')],
  ];
  return createPortal(
    <div className="wn-overlay" onClick={close}>
      <div className="wn-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={t('What’s new')}>
        <div className="wn-glow" aria-hidden="true" />
        <div className="wn-badge">✨</div>
        <h2>{t('What’s new')}</h2>
        <p className="wn-sub">{t('Hisab-Kitab has been updated')}</p>
        <ul>
          {items.map(([Icon, text], i) => (
            <li key={i} style={{ '--i': i }}><span><Icon size={18} /></span>{text}</li>
          ))}
        </ul>
        <button className="wn-btn" onClick={close}>{t('Let’s go')}</button>
      </div>
    </div>,
    document.body
  );
}
