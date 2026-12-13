import React from 'react';
import { LayoutDashboard, ListOrdered, MessageCircle, Settings, House, ChartColumn, Languages, Lock } from 'lucide-react';
import { useLang } from '../../context/LanguageContext';

// Admin: Settings lives in the sidebar on desktop and the dashboard top bar on mobile
// (keeps the mobile bar at five comfortable targets).
const adminTabs = [
  { id: 'dashboard',    label: 'Home',     Icon: LayoutDashboard },
  { id: 'transactions', label: 'Records',  Icon: ListOrdered },
  { id: 'insights',     label: 'Insights', Icon: ChartColumn },
  { id: 'fixed',        label: 'Rent',     Icon: House },
  { id: 'queries',      label: 'Chats',    Icon: MessageCircle },
  { id: 'settings',     label: 'Settings', Icon: Settings, desktopOnly: true },
];
// Papa's tabs use plain everyday words.
const viewerTabs = [
  { id: 'dashboard',    label: 'Ghar',        Icon: LayoutDashboard },
  { id: 'transactions', label: 'Hisab',       Icon: ListOrdered },
  { id: 'fixed',        label: 'Kiraya/Fees', Icon: House },
  { id: 'queries',      label: 'Sawal',       Icon: MessageCircle },
];

function BrandMark() {
  return (
    <svg width="34" height="34" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="navGold" x1="8" y1="14" x2="40" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F4DFA6" /><stop offset="100%" stopColor="#A7792A" />
        </linearGradient>
      </defs>
      <path d="M13 15L29 7L34 15H13Z" fill="#E7CD91" opacity="0.9" />
      <rect x="7" y="15" width="32" height="25" rx="6" fill="url(#navGold)" />
      <path d="M22 15H39V40H16L22 15Z" fill="#0b1d2c" opacity="0.45" />
      <rect x="30" y="23" width="11" height="8" rx="4" fill="#F8FAFC" />
      <circle cx="34.5" cy="27" r="2" fill="#0b1d2c" />
      <text x="15.5" y="33.5" fill="#FFF8E8" fontSize="14" fontWeight="800" fontFamily="Inter, sans-serif">₹</text>
    </svg>
  );
}

export default function BottomNav({ role, active, onChange, queryCount, onLock }) {
  const { t, lang, toggleLanguage } = useLang();
  const tabs = role === 'admin' ? adminTabs : viewerTabs;
  return (
    <nav className="app-nav no-print" aria-label="Main">
      <div className="app-nav-brand">
        <BrandMark />
        <div>
          <b>Hisab-<span>Kitab</span></b>
          <small>{role === 'admin' ? t('Admin workspace') : t('Ghar Ka Hisab')}</small>
        </div>
      </div>
      <div className="app-nav-section">{t('Menu')}</div>
      {tabs.map(({ id, label, Icon, desktopOnly }) => {
        const on = active === id;
        const badge = id === 'queries' && queryCount > 0;
        return (
          <button
            key={id}
            type="button"
            className={`nav-item ${on ? 'active' : ''} ${desktopOnly ? 'hide-mobile' : ''}`}
            onClick={() => onChange(id)}
            aria-current={on ? 'page' : undefined}
          >
            <Icon size={20} strokeWidth={on ? 2.3 : 1.8} />
            <span className="nav-label">{t(label)}</span>
            {badge && <span className="nav-badge">{queryCount > 9 ? '9+' : queryCount}</span>}
          </button>
        );
      })}
      <div className="app-nav-foot">
        <button type="button" className="nav-item" onClick={toggleLanguage}>
          <Languages size={19} /> <span className="nav-label">{lang === 'en' ? 'हिंदी में देखें' : 'View in English'}</span>
        </button>
        {onLock && (
          <button type="button" className="nav-item" onClick={onLock}>
            <Lock size={19} /> <span className="nav-label">{t('Lock')}</span>
          </button>
        )}
      </div>
    </nav>
  );
}
