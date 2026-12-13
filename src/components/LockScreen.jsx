import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Delete, ArrowLeft, Fingerprint } from 'lucide-react';
import { useLang } from '../context/LanguageContext';
import { FaceAvatar } from './shared/fx';
import { bioEnabled, bioSupported } from '../utils/biometric';

const R = 58;                       // progress ring radius
const C = 2 * Math.PI * R;

/*
 * Papa & Admin: the phone's own fingerprint/face OR the PIN (fingerprint key sits in the keypad,
 *               only when turned on for that role on this phone).
 * Admin first shows a decorative fingerprint pad: it scans (by itself, or on touch), always says
 * "mismatch", then the screen moves on to the PIN. It never unlocks anything —
 * only the PIN / the phone's own lock open Admin.
 */
export default function LockScreen({ role, onSuccess, onBiometric, onBack }) {
  const { t } = useLang();
  const isAdmin = role === 'admin';
  const [pin, setPin]       = useState('');
  const [error, setError]   = useState('');
  const [shake, setShake]   = useState(false);
  const [loading, setLoading] = useState(false);
  const [pressed, setPressed] = useState(null);
  const [bio, setBio] = useState(false);          // fingerprint/face usable for this role on this phone
  const [bioBusy, setBioBusy] = useState(false);
  const [done, setDone] = useState(false);
  const autoTried = useRef(false);
  const [decoy, setDecoy] = useState('idle'); // idle | scan | bad  (decorative pad, Admin only)
  const [stage, setStage] = useState(role === 'admin' ? 'decoy' : 'pin');
  const decoyTimers = useRef([]);

  const fail = useCallback((msg) => {
    setShake(true);
    try { navigator.vibrate?.([60, 40, 60]); } catch { /* not supported */ }
    setError(msg);
    setTimeout(() => { setShake(false); setPin(''); }, 520);
  }, []);

  const handleKey = useCallback(async (key) => {
    if (loading || done || stage !== 'pin') return;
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
      if (ok) setDone(true);
      else fail(t('Wrong PIN. Try again.'));
    }
  }, [pin, loading, done, stage, onSuccess, fail, t]);

  const askBio = useCallback(async () => {
    if (!onBiometric || bioBusy || done) return;
    setBioBusy(true); setError('');
    try {
      if (await onBiometric()) { setDone(true); return; }
      fail(t('Not recognised. Use your PIN.'));
    } catch (e) {
      // Cancelled by the user or needs a tap: they can tap the fingerprint key again or use the PIN.
      if (e?.name !== 'NotAllowedError' && e?.name !== 'AbortError') setError(t('Fingerprint / Face not available. Use your PIN.'));
    } finally { setBioBusy(false); }
  }, [onBiometric, bioBusy, done, fail, t]);

  // Decorative pad (Admin): only when someone touches it — scan… then always "mismatch", and the PIN un-blurs.
  // It does not touch login at all.
  const runDecoy = useCallback(() => {
    if (decoy !== 'idle' || done) return;
    decoyTimers.current.forEach(clearTimeout);
    setDecoy('scan'); setError('');
    try { navigator.vibrate?.(15); } catch { /* not supported */ }
    decoyTimers.current = [
      setTimeout(() => {
        setDecoy('bad');
        try { navigator.vibrate?.([70, 50, 70]); } catch { /* not supported */ }
      }, 1400),
      setTimeout(() => setStage('pin'), 2300),
      setTimeout(() => setDecoy('idle'), 3200),
    ];
  }, [decoy, done]);
  useEffect(() => () => decoyTimers.current.forEach(clearTimeout), []);

  // Is fingerprint/face on for this role here? If yes, ask straight away (like banking apps).
  useEffect(() => {
    let live = true;
    (async () => {
      if (stage !== 'pin' || !bioEnabled(role) || !(await bioSupported()) || !live) return;
      setBio(true);
      if (!autoTried.current) { autoTried.current = true; setTimeout(() => live && askBio(), 450); }
    })();
    return () => { live = false; };
  }, [role, stage]); // eslint-disable-line react-hooks/exhaustive-deps

  // Physical keyboard support (desktop)
  useEffect(() => {
    const onKey = (e) => {
      if (/^[0-9]$/.test(e.key) && stage === 'decoy') { setStage('pin'); setPin(e.key); }   // laptop: just type
      else if (/^[0-9]$/.test(e.key)) handleKey(e.key);
      else if (e.key === 'Backspace') handleKey('del');
      else if (e.key === 'Escape') onBack();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleKey, onBack, stage]);

  const keys = ['1','2','3','4','5','6','7','8','9','bio','0','del'];
  const progress = done ? 1 : pin.length / 4;
  const sub = stage === 'decoy'
    ? (decoy === 'bad' ? <span className="lock-err">{t('Fingerprint mismatch')}</span> : decoy === 'scan' ? t('Verifying…') : t('Place your finger on the scanner'))
    : error ? <span className="lock-err">{error}</span>
    : done ? <span className="lock-ok">{t('Unlocked')}</span>
    : bioBusy ? t('Touch the sensor or look at the phone')
    : loading ? t('Checking…')
    : t(bio ? 'Use fingerprint / face or enter PIN' : 'Enter your PIN to continue');

  return (
    <div className={`lock-page ${isAdmin ? 'is-admin' : 'is-papa'} ${done ? 'is-done' : ''} stage-${stage}`}>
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
        <p className="lock-sub" aria-live="polite" key={stage === 'decoy' ? 'd-' + decoy : error || (done ? 'ok' : bioBusy ? 'bio' : loading ? 'chk' : 'idle')}>{sub}</p>
      </div>

        <div className={`pin-stage ${stage === 'decoy' ? 'blurred' : 'shown'}`} aria-hidden={stage === 'decoy'}>
        {/* PIN Dots */}
        <div className={`pin-dots ${shake ? 'shake bad' : ''} ${loading ? 'busy' : ''} ${done ? 'ok' : ''}`} aria-label={`${pin.length} / 4`}>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className={`pin-dot ${i < pin.length || done ? 'filled' : ''}`} style={{ '--d': i }} />
          ))}
        </div>

        {/* Keypad */}
        <div className="keypad">
          {keys.map((key, i) => {
            if (key === 'bio') {
              if (!bio) return <div key={i} className="key key-empty" />;
              return (
                <button key={i} className={`key bio ${bioBusy ? 'scan' : ''}`} style={{ '--k': i }} onClick={askBio} disabled={loading || done}
                  aria-label={t('Unlock with fingerprint / face')}>
                  <Fingerprint size={26} />
                </button>
              );
            }
            if (key === 'del') return (
              <button key={i} className={`key del ${pressed === 'del' ? 'hit' : ''}`} style={{ '--k': i }} onClick={() => handleKey('del')} disabled={loading || done} aria-label="Delete">
                <Delete size={20} />
              </button>
            );
            return (
              <button key={i} className={`key ${pressed === key ? 'hit' : ''}`} style={{ '--k': i }}
                onClick={() => handleKey(key)} disabled={pin.length >= 4 || loading || done}>
                {key}
              </button>
            );
          })}
        </div>
        </div>

      {isAdmin && (
        <div className="fp-wrap">
          <button className={`fp-pad ${decoy}`} disabled={done} aria-label={t('Fingerprint')}
            onPointerDown={(e) => { e.preventDefault(); runDecoy(); }}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); runDecoy(); } }}
            onContextMenu={(e) => e.preventDefault()} onDragStart={(e) => e.preventDefault()}>
            <span className="fp-ring" aria-hidden="true" />
            <span className="fp-core">
              <Fingerprint size={34} strokeWidth={1.5} />
              <span className="fp-line" aria-hidden="true" />
            </span>
            <span className="fp-label">{decoy === 'scan' ? t('Scanning…') : decoy === 'bad' ? t('Not matched') : t('Touch to unlock')}</span>
          </button>
          {stage === 'decoy' && (
            <button className="try-pin" onClick={() => setStage('pin')}>{t('Try with PIN')}</button>
          )}
        </div>
      )}

      <button className="lock-back" onClick={onBack}>
        <ArrowLeft size={14} /> {t('Back')}
      </button>
    </div>
  );
}
