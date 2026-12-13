import React, { useState } from 'react';
import { useBackHandler } from '../utils/backStack';
import { Settings, ArrowRight, Globe, Lock } from 'lucide-react';
import { useLang } from '../context/LanguageContext';
import { LOCK_TIMEOUT } from '../context/AuthContext';
import { Sparkles } from './shared/fx';
import { Toran } from './shared/art';

function BrandWalletIcon() {
  return (
    <svg className="login-brand-icon" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="hkWalletGold" x1="6" y1="10" x2="42" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FCE7B2" />
          <stop offset="50%" stopColor="#DFAD52" />
          <stop offset="100%" stopColor="#9E6C22" />
        </linearGradient>
        <linearGradient id="hkWalletFront" x1="8" y1="18" x2="38" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E6B862" />
          <stop offset="100%" stopColor="#8F5B1B" />
        </linearGradient>
      </defs>
      {/* Back notes peeking out */}
      <path d="M13 15L29 7L34 15H13Z" fill="url(#hkWalletGold)" opacity="0.95" />
      <path d="M17 15L35 10L37 16H17Z" fill="#F9DF9B" opacity="0.8" />
      {/* Main wallet body */}
      <rect x="7" y="15" width="32" height="25" rx="5.5" fill="url(#hkWalletFront)" stroke="#FCE7B2" strokeWidth="1.2" />
      {/* Inner diagonal shading */}
      <path d="M22 15H39V40H16L22 15Z" fill="#062834" opacity="0.55" />
      {/* Clasp tab on right */}
      <rect x="30" y="23" width="11" height="8" rx="4" fill="#F8FAFC" stroke="#06222E" strokeWidth="1.2" />
      <circle cx="34.5" cy="27" r="2.2" fill="#06222E" />
      {/* Rupee symbol */}
      <text x="16.5" y="33.5" fill="#FFF8E8" fontSize="14.5" fontWeight="800" fontFamily="Inter, sans-serif">₹</text>
    </svg>
  );
}

function FamilyGroupIcon() {
  return (
    <svg width="28" height="20" viewBox="0 0 32 22" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="hkFamilyGold" x1="0" y1="0" x2="32" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FCE7B2" />
          <stop offset="100%" stopColor="#D6A146" />
        </linearGradient>
      </defs>
      {/* Left parent */}
      <circle cx="8.5" cy="6.2" r="2.6" fill="url(#hkFamilyGold)" />
      <path d="M4.2 17.5C4.2 13.6 6.1 11.2 8.5 11.2C10.9 11.2 12.8 13.6 12.8 17.5" fill="url(#hkFamilyGold)" />
      {/* Right parent */}
      <circle cx="23.5" cy="6.2" r="2.6" fill="url(#hkFamilyGold)" />
      <path d="M19.2 17.5C19.2 13.6 21.1 11.2 23.5 11.2C25.9 11.2 27.8 13.6 27.8 17.5" fill="url(#hkFamilyGold)" />
      {/* Center child */}
      <circle cx="16" cy="9.2" r="2.2" fill="#FFF4D6" />
      <path d="M12.6 19.2C12.6 15.8 14.1 13.7 16 13.7C17.9 13.7 19.4 15.8 19.4 19.2" fill="#FFF4D6" />
    </svg>
  );
}

function AdminShieldIcon() {
  return (
    <svg width="58" height="58" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="hkShieldGrad" x1="12" y1="8" x2="50" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFE9B3" />
          <stop offset="48%" stopColor="#DDA94B" />
          <stop offset="100%" stopColor="#9A681C" />
        </linearGradient>
        <linearGradient id="hkShieldInner" x1="18" y1="14" x2="44" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C99235" />
          <stop offset="100%" stopColor="#7C4E12" />
        </linearGradient>
      </defs>
      <path
        d="M32 6L52 14.5V30.5C52 43.2 43.5 52.8 32 57.5C20.5 52.8 12 43.2 12 30.5V14.5L32 6Z"
        fill="url(#hkShieldGrad)"
        stroke="#FFF2CC"
        strokeWidth="1.5"
      />
      <path
        d="M32 10.8L47.5 17.4V30.2C47.5 40.3 40.9 48.1 32 52.1C23.1 48.1 16.5 40.3 16.5 30.2V17.4L32 10.8Z"
        fill="url(#hkShieldInner)"
        opacity="0.88"
      />
      <text x="32" y="38.5" textAnchor="middle" fill="#FFF7DF" fontSize="22" fontWeight="800" fontFamily="Inter, sans-serif">₹</text>
      {/* Checkmark badge */}
      <circle cx="48" cy="46" r="10.5" fill="#F7DB95" stroke="#062834" strokeWidth="2.4" />
      <path d="M43.5 46.2L46.5 49.2L52.8 42.8" stroke="#06222E" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ViewerEyeInsightsIcon() {
  return (
    <svg width="62" height="58" viewBox="0 0 68 60" fill="none" aria-hidden="true">
      {/* Eye outline */}
      <path
        d="M6 27C12.5 15.8 22.4 10 34 10C45.6 10 55.5 15.8 62 27C55.5 38.2 45.6 44 34 44C22.4 44 12.5 38.2 6 27Z"
        stroke="#06212E"
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      {/* Pupil */}
      <circle cx="34" cy="26.5" r="8.5" fill="#06212E" />
      <circle cx="31.5" cy="24" r="2.8" fill="#FAF2DE" />
      {/* Mask behind bars */}
      <rect x="33" y="29" width="26" height="24" rx="4" fill="#F8EDD3" />
      {/* Ascending bars */}
      <rect x="36" y="42" width="4.8" height="9" rx="1.2" fill="#06212E" />
      <rect x="43" y="37" width="4.8" height="14" rx="1.2" fill="#06212E" />
      <rect x="50" y="32" width="4.8" height="19" rx="1.2" fill="#06212E" />
      {/* Growth trend arrow */}
      <path d="M35 39L43 32L47 34.5L55.5 25.5" stroke="#06212E" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M50.5 25H56V30.5" stroke="#06212E" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SecurityShieldIcon() {
  return (
    <svg width="28" height="32" viewBox="0 0 32 36" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="hkSecGold" x1="4" y1="2" x2="28" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FCE7B2" />
          <stop offset="100%" stopColor="#C8933B" />
        </linearGradient>
      </defs>
      <path
        d="M16 2.5L28 7.5V16.8C28 24.4 22.9 30.3 16 33.2C9.1 30.3 4 24.4 4 16.8V7.5L16 2.5Z"
        stroke="url(#hkSecGold)"
        strokeWidth="2"
        fill="rgba(228, 184, 97, 0.08)"
      />
      <rect x="11" y="15.5" width="10" height="8.5" rx="2" fill="url(#hkSecGold)" />
      <path d="M13 15.5V13C13 11.3 14.3 10 16 10C17.7 10 19 11.3 19 13V15.5" stroke="url(#hkSecGold)" strokeWidth="2" strokeLinecap="round" />
      <circle cx="16" cy="19.5" r="1.2" fill="#041923" />
    </svg>
  );
}

// Display-only: derived from the real auto-lock setting so the text can never drift from it.
const LOCK_MINUTES = Math.round(LOCK_TIMEOUT / 60000);

export default function RoleSelect({ onSelectRole }) {
  const { lang, toggleLanguage, t } = useLang();
  const [showMenu, setShowMenu] = useState(false);
  useBackHandler(showMenu, () => setShowMenu(false));

  const adminDesc = t('Manage entries, expenses & settings') === 'Manage entries, expenses & settings'
    ? 'Manage income, expenses, transactions and settings.'
    : t('Manage entries, expenses & settings');
  const viewerDesc = t('View spending, charts & ask questions') === 'View spending, charts & ask questions'
    ? 'For Papa — see this month’s hisab and ask questions.'
    : t('View spending, charts & ask questions');

  return (
    <div className="login-shell" onClick={() => showMenu && setShowMenu(false)}>
      <div className="petals" aria-hidden="true">{Array.from({ length: 10 }).map((_, i) => <i key={i} style={{ '--p': i }} />)}</div>
      <div className="login-bokeh" aria-hidden="true">{Array.from({ length: 14 }).map((_, i) => <i key={i} style={{ '--b': i }} />)}</div>
            <div className="login-settings-wrap corner" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className="login-settings-btn"
                onClick={() => setShowMenu((s) => !s)}
                aria-label="Preferences"
                aria-expanded={showMenu}
              >
                <Settings size={18} />
              </button>

              {showMenu && (
                <div className="login-menu">
                  <button
                    type="button"
                    className="login-menu-item"
                    onClick={() => { toggleLanguage(); setShowMenu(false); }}
                  >
                    <span><Globe size={14} color="#ecc97c" /> Language</span>
                    <b>{lang === 'en' ? 'EN → हिं' : 'हिं → EN'}</b>
                  </button>
                  <div className="login-menu-note">
                    <Lock size={11} color="#ecc97c" /> PIN Protected Session
                  </div>
                </div>
              )}
            </div>
      <div className="login-layout">
        {/* ══ PHOTOGRAPH (original father & son photo, optimised WebP) ══ */}
        <div className="login-visual">
          <img
            src="/family-login-bg.webp"
            srcSet="/family-login-bg-720.webp 720w, /family-login-bg.webp 1199w"
            sizes="(min-width: 1024px) 54vw, (min-width: 640px) 600px, 100vw"
            alt="Father and son"
            className="login-photo-img"
            fetchPriority="high"
            decoding="async"
          />
          <div className="login-photo-blend" />
          <Sparkles n={8} />
          <Toran className="login-toran" />

          <div className="login-quote" aria-hidden="true">
            <div className="login-quote-text">
              <div>Better Finance...</div>
              <div>Stronger Family...</div>
            </div>
            <svg viewBox="0 0 116 12" fill="none">
              <path d="M4 9C38 2.5 82 2 112 7" stroke="#C8933B" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        {/* ══ CONTENT PANEL (right column on desktop; flows around the photo on mobile) ══ */}
        <div className="login-panel">
          <header className="login-header">
            <div className="login-brand">
              <BrandWalletIcon />
              <div className="login-brand-divider" />
              <div style={{ minWidth: 0 }}>
                <div className="login-brand-name">
                  <span>Hisab-</span>
                  <span className="login-gold-text">Kitab</span>
                </div>
                <p className="login-brand-tag">Every Rupee. Every Record. Together.</p>
              </div>
            </div>

          </header>

          <div className="login-hero-copy">
            <h1 className="login-title">
              {'Welcome to Your'.split(' ').map((w, i) => <span key={w} className="lt-word" style={{ '--w': i }}>{w}&nbsp;</span>)}
              <span className="login-gold-text lt-gold">Family Ledger</span>
            </h1>
            <div className="login-divider-row">
              <span className="login-divider-line" />
              <FamilyGroupIcon />
              <span className="login-divider-line right" />
            </div>
            <p className="login-subtitle">
              One place to manage, track and understand your family&apos;s finances.
            </p>
          </div>

          <div className="login-cards-grid">
            <button type="button" className="role-card role-card-admin" onClick={() => onSelectRole('admin')}>
              <svg className="role-card-wave" viewBox="0 0 200 220" preserveAspectRatio="none" fill="none" aria-hidden="true">
                <path d="M-10 115C45 85 110 105 210 58V125C120 138 55 118 -10 142Z" fill="rgba(229, 189, 108, 0.08)" />
                <path d="M-10 115C45 85 110 105 210 58" stroke="rgba(235, 198, 118, 0.4)" strokeWidth="1.2" />
              </svg>
              <div className="role-card-icon"><AdminShieldIcon /></div>
              <div className="role-card-body">
                <div className="role-card-title">Admin</div>
                <p className="role-card-desc">{adminDesc}</p>
              </div>
              <div className="role-card-arrow"><ArrowRight size={17} strokeWidth={2.5} /></div>
            </button>

            <button type="button" className="role-card role-card-viewer" onClick={() => onSelectRole('viewer')}>
              <svg className="role-card-wave" viewBox="0 0 200 220" preserveAspectRatio="none" fill="none" aria-hidden="true">
                <path d="M-10 105C55 82 125 95 210 62" stroke="rgba(208, 165, 86, 0.45)" strokeWidth="1.2" />
                <path d="M80 225C130 205 165 185 208 188V225H80Z" fill="#07313D" opacity="0.92" />
              </svg>
              <div className="role-card-icon"><ViewerEyeInsightsIcon /></div>
              <div className="role-card-body">
                <div className="role-card-title">{t('Papa')}</div>
                <p className="role-card-desc">{viewerDesc}</p>
              </div>
              <div className="role-card-arrow"><ArrowRight size={17} strokeWidth={2.5} /></div>
            </button>
          </div>

          <div className="login-security-row">
            <span className="login-divider-line" />
            <div className="login-security">
              <SecurityShieldIcon />
              <div>
                <div className="login-security-title">Protected with PIN security</div>
                <div className="login-security-sub">
                  Automatically locks after {LOCK_MINUTES} minutes of inactivity
                </div>
              </div>
            </div>
            <span className="login-divider-line right" />
          </div>

          <svg className="login-skyline" viewBox="0 0 460 72" preserveAspectRatio="none" fill="none" aria-hidden="true">
            <defs>
              <linearGradient id="hkBottomGold" x1="0" y1="68" x2="460" y2="38" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#9A681C" />
                <stop offset="55%" stopColor="#E6BA64" />
                <stop offset="100%" stopColor="#F9DF9B" />
              </linearGradient>
            </defs>
            <path
              d="M0 58H18V46L28 38L38 46V58H50V44L60 36L70 44V58H96V48H116V58H332V46L348 34L364 46V58H376V40L392 28L408 40V58H422V44L436 35L450 44V58H460V72H0V58Z"
              fill="rgba(8, 42, 54, 0.55)"
            />
            <path d="M0 64C120 42 260 56 460 32V72H0V64Z" fill="#020E14" />
            <path d="M0 64C120 42 260 56 460 32" stroke="url(#hkBottomGold)" strokeWidth="2.2" />
            <path d="M225 72C315 58 395 45 460 36V72H225Z" fill="url(#hkBottomGold)" opacity="0.88" />
          </svg>
        </div>
      </div>
    </div>
  );
}
