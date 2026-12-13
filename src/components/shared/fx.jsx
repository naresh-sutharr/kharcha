import React from 'react';

/* Decorative, purely visual pieces (no data). All honour prefers-reduced-motion via CSS. */

const PHOTO = '/family-login-bg-720.webp';

/** Circular face crop from the family photo. who: 'papa' | 'son'. */
export function FaceAvatar({ who = 'papa', size = 56, ring = true, className = '' }) {
  // Face centres as fractions of the 1199×1312 photo: son (.39, .145), father (.665, .435); face ≈ .19 of width.
  const c = who === 'son' ? [0.39, 0.145] : [0.665, 0.44];
  const w = (size * 0.74) / 0.19;          // rendered photo width so the face fills ~74% of the circle
  const h = w * (1312 / 1199);
  const x = -(c[0] * w - size / 2);
  const y = Math.min(0, -(c[1] * h - size / 2));
  return (
    <span className={`face-av ${ring ? 'ring' : ''} ${className}`} style={{ width: size, height: size }} aria-hidden="true">
      <span style={{ backgroundImage: `url(${PHOTO})`, backgroundSize: `${w}px ${h}px`, backgroundPosition: `${x}px ${y}px` }} />
    </span>
  );
}

/** Slow-moving glow + floating rupee coins + shine sweep, for behind a big amount. */
export function MoneyFX({ coins = 5 }) {
  return (
    <div className="mfx" aria-hidden="true">
      <span className="mfx-aurora" />
      <span className="mfx-grid" />
      {Array.from({ length: coins }).map((_, i) => (
        <span key={i} className="mfx-coin" style={{ '--c': i }}>₹</span>
      ))}
      <span className="mfx-shine" />
    </div>
  );
}

/** Tiny twinkling sparkles. */
export function Sparkles({ n = 7 }) {
  return (
    <div className="sparkles" aria-hidden="true">
      {Array.from({ length: n }).map((_, i) => <i key={i} style={{ '--s': i }} />)}
    </div>
  );
}

/** Animated progress ring. */
export function Ring({ pct = 0, size = 112, stroke = 11, children, color = 'url(#ringGold)' }) {
  const r = (size - stroke) / 2;
  const C = 2 * Math.PI * r;
  const off = C * (1 - Math.max(0, Math.min(pct, 100)) / 100);
  return (
    <div className="fx-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <defs>
          <linearGradient id="ringGold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fff1c9" />
            <stop offset="55%" stopColor="#e7c06a" />
            <stop offset="100%" stopColor="#c48a2c" />
          </linearGradient>
          <linearGradient id="ringHot" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffd2a8" />
            <stop offset="100%" stopColor="#e0614a" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,.14)" strokeWidth={stroke} />
        <circle className="fx-ring-val" cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke}
          strokeLinecap="round" strokeDasharray={C} style={{ '--C': C, '--off': off }} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      <div className="fx-ring-in">{children}</div>
    </div>
  );
}
