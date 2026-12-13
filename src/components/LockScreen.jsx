import React, { useState, useCallback, useEffect } from 'react';
import { Delete, ArrowLeft } from 'lucide-react';
import { useLang } from '../context/LanguageContext';
import { FaceAvatar, Sparkles } from './shared/fx';

export default function LockScreen({ role, onSuccess, onBack }) {
  const { t } = useLang();
  const [pin, setPin]       = useState('');
  const [error, setError]   = useState('');
  const [shake, setShake]   = useState(false);
  const [loading, setLoading] = useState(false);
  const [pressed, setPressed] = useState(null);

  const handleKey = useCallback(async (key) => {
    if (loading) return;
    setPressed(key);
    setTimeout(() => setPressed(p => (p === key ? null : p)), 180);
    if (key === 'del') { setPin(p => p.slice(0, -1)); setError(''); return; }
    if (pin.length >= 4) return;

    const newPin = pin + key;
    setPin(newPin);
    setError('');

    if (newPin.length >= 4) {
      setLoading(true);
      // Let the last dot's animation play before checking (the check itself is unchanged).
      await new Promise(r => setTimeout(r, 260));
      const ok = await onSuccess(newPin);
      setLoading(false);
      if (!ok) {
        setShake(true);
        try { navigator.vibrate?.([60, 40, 60]); } catch { /* not supported */ }
        setError(t('Wrong PIN. Try again.'));
        setTimeout(() => { setShake(false); setPin(''); }, 520);
      }
    }
  }, [pin, loading, onSuccess, t]);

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

  const keys = ['1','2','3','4','5','6','7','8','9','','0','del'];
  const isAdmin = role === 'admin';

  return (
    <div className={`lock-page ${isAdmin ? 'is-admin' : 'is-papa'}`}>
      <div className="lock-bg" aria-hidden="true">
        <img src="/family-login-bg-720.webp" alt="" />
      </div>
      <Sparkles n={9} />

      <div className="lock-head">
        <div className={`lock-avatar ${loading ? 'busy' : ''} ${shake ? 'bad' : ''}`}>
          <span className="lock-halo" />
          <FaceAvatar who={isAdmin ? 'son' : 'papa'} size={92} ring={false} />
        </div>
        <h2 className="lock-title">{isAdmin ? t('Admin Access') : t('Papa')}</h2>
        <p className="lock-sub" aria-live="polite">
          {error ? <span className="lock-err">{error}</span> : loading ? t('Checking…') : t('Enter your PIN to continue')}
        </p>
      </div>

      {/* PIN Dots */}
      <div className={`pin-dots ${shake ? 'shake bad' : ''} ${loading ? 'busy' : ''}`} aria-label={`${pin.length} / 4`}>
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className={`pin-dot ${i < pin.length ? 'filled' : ''}`} style={{ '--d': i }} />
        ))}
      </div>

      {/* Keypad */}
      <div className="keypad">
        {keys.map((key, i) => {
          if (key === '') return <div key={i} className="key key-empty" />;
          if (key === 'del') return (
            <button key={i} className={`key del ${pressed === 'del' ? 'hit' : ''}`} onClick={() => handleKey('del')} disabled={loading} aria-label="Delete">
              <Delete size={20} />
            </button>
          );
          return (
            <button key={i} className={`key ${pressed === key ? 'hit' : ''}`} style={{ '--k': i }}
              onClick={() => handleKey(key)} disabled={pin.length >= 4 || loading}>
              {key}
            </button>
          );
        })}
      </div>

      <button className="lock-back" onClick={onBack}>
        <ArrowLeft size={14} /> {t('Back')}
      </button>
    </div>
  );
}
