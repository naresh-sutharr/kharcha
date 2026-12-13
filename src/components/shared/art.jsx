import React from 'react';

/* Hand-made SVG illustrations (no image files → instant, crisp, animated with CSS). Decorative only. */

/** Wallet with notes and a coin. */
export function WalletArt({ className = '' }) {
  return (
    <svg className={`art-wallet ${className}`} viewBox="0 0 140 120" aria-hidden="true">
      <defs>
        <linearGradient id="wBody" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#e9b75a" /><stop offset="100%" stopColor="#9a6418" /></linearGradient>
        <linearGradient id="wNote" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#bff0c9" /><stop offset="100%" stopColor="#5cbf7c" /></linearGradient>
        <radialGradient id="wCoin" cx="35%" cy="30%" r="70%"><stop offset="0%" stopColor="#fff6d8" /><stop offset="60%" stopColor="#f0c45a" /><stop offset="100%" stopColor="#b8862e" /></radialGradient>
      </defs>
      <g className="aw-note n1"><rect x="30" y="18" width="70" height="38" rx="5" fill="url(#wNote)" transform="rotate(-12 65 37)" /><text x="58" y="44" fontSize="16" fontWeight="800" fill="#1f7a3a" transform="rotate(-12 65 37)">₹</text></g>
      <g className="aw-note n2"><rect x="40" y="14" width="70" height="38" rx="5" fill="url(#wNote)" transform="rotate(8 75 33)" opacity=".95" /><text x="68" y="40" fontSize="16" fontWeight="800" fill="#1f7a3a" transform="rotate(8 75 33)">₹</text></g>
      <rect x="14" y="42" width="112" height="70" rx="14" fill="url(#wBody)" />
      <rect x="14" y="42" width="112" height="16" rx="8" fill="#ffffff" opacity=".18" />
      <rect x="92" y="64" width="40" height="26" rx="10" fill="#0b1d2c" />
      <circle cx="108" cy="77" r="5" fill="#f3d58f" />
      <g className="aw-coin c1"><circle cx="30" cy="104" r="12" fill="url(#wCoin)" /><text x="25" y="109" fontSize="13" fontWeight="800" fill="#7a5413">₹</text></g>
      <g className="aw-coin c2"><circle cx="54" cy="110" r="9" fill="url(#wCoin)" /></g>
    </svg>
  );
}

/** Piggy bank with a coin dropping in. */
export function PiggyArt({ className = '' }) {
  return (
    <svg className={`art-piggy ${className}`} viewBox="0 0 120 100" aria-hidden="true">
      <defs>
        <linearGradient id="pBody" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#ffc2cf" /><stop offset="100%" stopColor="#ec7f98" /></linearGradient>
        <radialGradient id="pCoin" cx="35%" cy="30%" r="70%"><stop offset="0%" stopColor="#fff6d8" /><stop offset="60%" stopColor="#f0c45a" /><stop offset="100%" stopColor="#b8862e" /></radialGradient>
      </defs>
      <g className="pg-coin"><circle cx="62" cy="14" r="9" fill="url(#pCoin)" /><text x="58" y="18.5" fontSize="11" fontWeight="800" fill="#7a5413">₹</text></g>
      <ellipse cx="60" cy="62" rx="42" ry="30" fill="url(#pBody)" />
      <rect x="52" y="33" width="18" height="4" rx="2" fill="#b4485f" />
      <path d="M28 40 L22 24 L40 34Z" fill="#ec7f98" />
      <ellipse cx="100" cy="62" rx="10" ry="9" fill="#f59ab0" />
      <circle cx="97" cy="60" r="1.8" fill="#b4485f" /><circle cx="103" cy="60" r="1.8" fill="#b4485f" />
      <circle cx="84" cy="50" r="3" fill="#3a2230" />
      <rect x="34" y="84" width="10" height="12" rx="4" fill="#ec7f98" /><rect x="72" y="84" width="10" height="12" rx="4" fill="#ec7f98" />
      <path d="M18 60 q-10 -4 -6 -12" stroke="#ec7f98" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  );
}

/** Little house with a glowing window and smoke. */
export function HouseArt({ className = '' }) {
  return (
    <svg className={`art-house ${className}`} viewBox="0 0 120 100" aria-hidden="true">
      <defs>
        <linearGradient id="hRoof" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#e2703f" /><stop offset="100%" stopColor="#b44b23" /></linearGradient>
        <linearGradient id="hWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#fff6e3" /><stop offset="100%" stopColor="#f1dcb2" /></linearGradient>
      </defs>
      <g className="hs-smoke"><circle cx="86" cy="14" r="5" fill="#d8dee6" /><circle cx="92" cy="6" r="4" fill="#e6ebf0" /></g>
      <rect x="80" y="20" width="10" height="18" fill="#9a3f1c" />
      <rect x="24" y="46" width="72" height="46" rx="4" fill="url(#hWall)" />
      <path d="M14 50 L60 14 L106 50Z" fill="url(#hRoof)" />
      <rect x="52" y="64" width="18" height="28" rx="3" fill="#8a5a2b" />
      <rect className="hs-win" x="32" y="58" width="14" height="14" rx="2" fill="#ffd66b" />
      <rect className="hs-win" x="76" y="58" width="12" height="14" rx="2" fill="#ffd66b" />
      <rect x="10" y="92" width="100" height="4" rx="2" fill="#8bc48a" />
    </svg>
  );
}

/** Soft drifting colour orbs for page backgrounds. */
export function BgOrbs({ tone = 'warm' }) {
  return (
    <div className={`bg-orbs ${tone}`} aria-hidden="true">
      <i /><i /><i />
    </div>
  );
}
