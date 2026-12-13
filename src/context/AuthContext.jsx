import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { hashPin, verifyPin } from '../utils/crypto';
import { bioVerify, bioEnabled } from '../utils/biometric';

const ADMIN_BIO_WINDOW = 2 * 60 * 1000; // PIN must follow the fingerprint within 2 minutes

// ─────────────────────────────────────────────────────────────────
//  AUTH — 100% local, zero network calls. Instant login always.
//  Hardcoded defaults: Admin=3120, Papa=9660
//  PIN changes are saved to localStorage on this device.
// ─────────────────────────────────────────────────────────────────

const AuthContext = createContext(null);
export const LOCK_TIMEOUT = 10 * 60 * 1000; // 10 minutes

const PINS = {
  admin:  { key: 'hk_admin_hash',  default: '3120' },
  viewer: { key: 'hk_viewer_hash_2', default: '1050' },
};

// Get PIN hash from localStorage — if not set, hash the default and store it
async function getPinHash(role) {
  const { key, default: def } = PINS[role];
  const stored = localStorage.getItem(key);
  if (stored) return stored;
  const hash = await hashPin(def);
  localStorage.setItem(key, hash);
  return hash;
}

// Pre-hash and cache both PINs at startup (runs once, ~5ms)
async function initPins() {
  await getPinHash('admin');
  await getPinHash('viewer');
}

export function AuthProvider({ children }) {
  const [role, setRole] = useState(null);
  const lockTimer = useRef(null);

  useEffect(() => { initPins(); }, []);

  const resetLockTimer = useCallback(() => {
    if (lockTimer.current) clearTimeout(lockTimer.current);
    if (role) lockTimer.current = setTimeout(() => setRole(null), LOCK_TIMEOUT);
  }, [role]);

  useEffect(() => {
    if (!role) return;
    const events = ['mousemove', 'keydown', 'touchstart', 'click', 'scroll'];
    events.forEach(e => window.addEventListener(e, resetLockTimer, { passive: true }));
    resetLockTimer();
    return () => {
      events.forEach(e => window.removeEventListener(e, resetLockTimer));
      if (lockTimer.current) clearTimeout(lockTimer.current);
    };
  }, [role, resetLockTimer]);

  // Admin with fingerprint turned on (this phone): BOTH are needed every time —
  // fingerprint first (gives a short one-time pass), then the PIN. PIN check itself is unchanged.
  const adminBioPass = useRef(0);
  async function loginAsAdmin(pin) {
    const hash = await getPinHash('admin');
    const ok = await verifyPin(pin, hash);
    if (ok && bioEnabled('admin')) {
      const fresh = Date.now() - adminBioPass.current < ADMIN_BIO_WINDOW;
      adminBioPass.current = 0;
      if (!fresh) return false;
    }
    if (ok) { setRole('admin'); return true; }
    return false;
  }

  async function loginAsViewer(pin) {
    const hash = await getPinHash('viewer');
    const ok = await verifyPin(pin, hash);
    if (ok) { setRole('viewer'); return true; }
    return false;
  }

  // Fingerprint / Face shortcut (added). The PIN path above is unchanged.
  // Papa: fingerprint alone opens. Admin: fingerprint only unlocks the PIN step (returns 'pin').
  async function loginWithBiometric(forRole) {
    if (forRole !== 'admin' && forRole !== 'viewer') return false;
    const ok = await bioVerify(forRole);
    if (!ok) { if (forRole === 'admin') adminBioPass.current = 0; return false; }
    if (forRole === 'admin') { adminBioPass.current = Date.now(); return 'pin'; }
    setRole(forRole); return true;
  }

  async function changePin(forRole, oldPin, newPin) {
    const hash = await getPinHash(forRole);
    const valid = await verifyPin(oldPin, hash);
    if (!valid) return { ok: false, error: 'Old PIN is incorrect' };
    if (newPin.length < 4) return { ok: false, error: 'PIN must be at least 4 digits' };
    const newHash = await hashPin(newPin);
    localStorage.setItem(PINS[forRole].key, newHash);
    return { ok: true };
  }

  function logout() { setRole(null); }

  return (
    <AuthContext.Provider value={{ role, initialized: true, loginAsAdmin, loginAsViewer, loginWithBiometric, changePin, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
