import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Delete, ArrowLeft, Fingerprint, Check, ShieldCheck } from 'lucide-react';
import { useLang } from '../context/LanguageContext';
import { FaceAvatar } from './shared/fx';
import { bioEnabled, bioSupported } from '../utils/biometric';

const R = 58;                       // progress ring radius
const C = 2 * Math.PI * R;
const PASS_MS = 110 * 1000;         // a little under the 2-minute window in AuthContext

/*
 * Papa:  fingerprint/face OR PIN (fingerprint key sits in the keypad).
 * Admin with fingerprint on: BOTH, every time — step 1 fingerprint pad (below the keypad),
 *        then step 2 the PIN. The keypad stays locked until the fingerprint passes.
 */
export default function LockScreen({ role, onSuccess, onBiometric, onBack }) {
  const { t } = useLang();
  const isAdmin = role === 'admin';
  const twoStep = isAdmin && bioEnabled('admin');
  const [pin, setPin]       = useState('');
  const [error, setError]   = useState('');
  const [shake, setShake]   = useState(false);
  const [loading, setLoading] = useState(false);
  const [pressed, setPressed] = useState(null);
  const [bio, setBio] = useState(false);          // fingerprint/face usable for this role on this phone
  const [bioBusy, setBioBusy] = useState(false);
  const [bioOk, setBioOk] = useState(false);      // admin step 1 passed
  const [bioBad, setBioBad] = useState(false);
  const [done, setDone] = useState(false);
  const autoTried = useRef(false);
  const bioAt = useRef(0);
  const pinLocked = twoStep && !bioOk;

  const fail = useCallback((msg) => {
    setShake(true);
    try { navigator.vibrate?.([60, 40, 60]); } catch { /* not supported */ }
    setError(msg);
    setTimeout(() => { setShake(false); setPin(''); }, 520);
  }, []);

  const handleKey = useCallback(async (key) => {
    if (loading || done || pinLocked) return;
    setPressed(key);
    setTimeout(() => setPressed(p => (p === key ? null : p)), 180);
    if (key === 'del') { setPin(p => p.slice(0, -1)); setError(''); return; }
    if (pin.length >= 4) return;

    const newPin = pin + key;
    setPin(newPin);
    setError('');
    try { navigator.vibrate?.(8); } catch { /* not supported */ }

    if (newPin.length >= 4) {
      setLoading(true);
      // Let the last dot's animation play before checking (the check itself is unchanged).
      await new Promise(r => setTimeout(r, 260));
      const ok = await onSuccess(newPin);
      setLoading(false);
      if (ok) { setDone(true); return; }
      if (twoStep && Date.now() - bioAt.current > PASS_MS) {
        // The fingerprint pass ran out: start again from step 1.
        setBioOk(false);
        fail(t('Time up. Touch the fingerprint again.'));
      } else fail(t('Wrong PIN. Try again.'));
    }
  }, [pin, loading, done, pinLocked, twoStep, onSuccess, fail, t]);

  const askBio = useCallback(async () => {
    if (!onBiometric || bioBusy || done || bioOk) return;
    setBioBusy(true); setError(''); setBioBad(false);
    try {
      const res = await onBiometric();
      if (res === 'pin') {                         // admin: step 1 done → now the PIN
        bioAt.current = Date.now();
        setBioOk(true);
        try { navigator.vibrate?.(20); } catch { /* not supported */ }
        return;
      }
      if (res) { setDone(true); return; }
      setBioBad(true); setTimeout(() => setBioBad(false), 700);
      fail(twoStep ? t('Not recognised. Try again.') : t('Not recognised. Use your PIN.'));
    } catch (e) {
      // Cancelled by the user or needs a tap: they can tap the fingerprint again.
      if (e?.name !== 'NotAllowedError' && e?.name !== 'AbortError') setError(t('Fingerprint / Face not available. Use your PIN.'));
      else if (twoStep) setError(t('Tap the fingerprint to continue'));
    } finally { setBioBusy(false); }
  }, [onBiometric, bioBusy, done, bioOk, twoStep, fail, t]);

  // Is fingerprint/face on for this role here? If yes, ask straight away (like banking apps).
  useEffect(() => {
    let live = true;
    (async () => {
      if (!bioEnabled(role)) return;
      const ok = await bioSupported();
      if (!live) return;
      if (!ok) { if (twoStep) setError(t('Fingerprint is not available on this phone right now')); return; }
      setBio(true);
      if (!autoTried.current) { autoTried.current = true; setTimeout(() => live && askBio(), 450); }
    })();
    return () => { live = false; };
  }, [role]); // eslint-disable-line react-hooks/exhaustive-deps

  // Physical keyboard support (desktop)
  useEffect(() => {
    const onKey = (e) => {
      if (/^[0-9]$/.test(e.key)) handleKey(e.key);
      else if (e.key === 'Backspace') handleKey('del');
      else if (e.key === 'Escape') onBack();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleKey, onBack]);

  const keys = ['1','2','3','4','5','6','7','8','9','bio','0','del'];
  const progress = done ? 1 : twoStep ? (bioOk ? 0.5 + pin.length / 8 : 0) : pin.length / 4;
  const sub = error ? <span className="lock-err">{error}</span>
    : done ? <span className="lock-ok">{t('Unlocked')}</span>
    : bioBusy ? t('Touch the sensor or look at the phone')
    : loading ? t('Checking…')
    : twoStep ? (bioOk ? t('Step 2 of 2 · Enter your PIN') : t('Step 1 of 2 · Touch the fingerprint'))
    : t(bio ? 'Use fingerprint / face or enter PIN' : 'Enter your PIN to continue');

  return (
    <div className={`lock-page ${isAdmin ? 'is-admin' : 'is-papa'} ${done ? 'is-done' : ''} ${twoStep ? 'two-step' : ''}`}>
      <div className="lock-bg" aria-hidden="true">
        <img src="/family-login-bg-720.webp" alt="" />
      </div>
      <div className="lock-glow" aria-hidden="true"><i /><i /><i /></div>

      <div className="lock-head">
        <div className={`lock-avatar ${loading || bioBusy ? 'busy' : ''} ${shake ? 'bad' : ''}`}>
          <svg className="lock-ring" viewBox="0 0 128 128" aria-hidden="true">
            <defs>
              <linearGradient id="lockRingG" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#fce7b2" /><stop offset="0.55" stopColor="#e4b861" /><stop offset="1" stopColor="#c7933b" />
              </linearGradient>
            </defs>
            <circle className="lr-track" cx="64" cy="64" r={R} />
            <circle className="lr-fill" cx="64" cy="64" r={R} strokeDasharray={C} strokeDashoffset={C * (1 - progress)} />
          </svg>
          <span className="lock-pulse" />
          <FaceAvatar who={isAdmin ? 'son' : 'papa'} size={92} ring={false} />
          {done && <span className="lock-check" aria-hidden="true">✓</span>}
        </div>
        <h2 className="lock-title">{isAdmin ? t('Admin Access') : t('Papa')}</h2>
        {twoStep && (
          <div className="lock-steps" aria-hidden="true">
            <span className={`ls-step ${bioOk ? 'ok' : 'on'}`}>{bioOk ? <Check size={12} strokeWidth={3} /> : '1'} {t('Fingerprint')}</span>
            <i className={bioOk ? 'ok' : ''} />
            <span className={`ls-step ${done ? 'ok' : bioOk ? 'on' : ''}`}>{done ? <Check size={12} strokeWidth={3} /> : '2'} PIN</span>
          </div>
        )}
        <p className="lock-sub" aria-live="polite" key={error || (done ? 'ok' : bioBusy ? 'bio' : loading ? 'chk' : bioOk ? 's2' : 'idle')}>{sub}</p>
      </div>

      {/* PIN Dots */}
      <div className={`pin-dots ${shake ? 'shake bad' : ''} ${loading ? 'busy' : ''} ${done ? 'ok' : ''} ${pinLocked ? 'locked' : ''}`} aria-label={`${pin.length} / 4`}>
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className={`pin-dot ${i < pin.length || done ? 'filled' : ''}`} style={{ '--d': i }} />
        ))}
      </div>

      {/* Keypad */}
      <div className={`keypad ${pinLocked ? 'locked' : ''}`} aria-disabled={pinLocked}>
        {keys.map((key, i) => {
          if (key === 'bio') {
            if (!bio || twoStep) return <div key={i} className="key key-empty" />;
            return (
              <button key={i} className={`key bio ${bioBusy ? 'scan' : ''}`} style={{ '--k': i }} onClick={askBio} disabled={loading || done}
                aria-label={t('Unlock with fingerprint / face')}>
                <Fingerprint size={26} />
              </button>
            );
          }
          if (key === 'del') return (
            <button key={i} className={`key del ${pressed === 'del' ? 'hit' : ''}`} style={{ '--k': i }} onClick={() => handleKey('del')} disabled={loading || done || pinLocked} aria-label="Delete">
              <Delete size={20} />
            </button>
          );
          return (
            <button key={i} className={`key ${pressed === key ? 'hit' : ''}`} style={{ '--k': i }}
              onClick={() => handleKey(key)} disabled={pin.length >= 4 || loading || done || pinLocked}>
              {key}
            </button>
          );
        })}
      </div>

      {/* Admin: big fingerprint pad under the PIN */}
      {twoStep && (
        <button className={`fp-pad ${bioBusy ? 'scan' : ''} ${bioOk ? 'ok' : ''} ${bioBad ? 'bad' : ''}`} onClick={askBio}
          disabled={!bio || bioOk || done} aria-label={t('Unlock with fingerprint / face')}>
          <span className="fp-ring" aria-hidden="true" />
          <span className="fp-ring r2" aria-hidden="true" />
          <span className="fp-core">
            {bioOk ? <ShieldCheck size={34} /> : <Fingerprint size={40} strokeWidth={1.5} />}
            <span className="fp-line" aria-hidden="true" />
          </span>
          <span className="fp-label">{bioOk ? t('Fingerprint matched') : bioBusy ? t('Scanning…') : t('Touch to scan')}</span>
        </button>
      )}

      <button className="lock-back" onClick={onBack}>
        <ArrowLeft size={14} /> {t('Back')}
      </button>
    </div>
  );
}
