import React, { useState, useCallback } from 'react';
import { Delete, ShieldCheck, Eye, ArrowLeft } from 'lucide-react';
import { useLang } from '../context/LanguageContext';

export default function LockScreen({ role, onSuccess, onBack }) {
  const { t } = useLang();
  const [pin, setPin]       = useState('');
  const [error, setError]   = useState('');
  const [shake, setShake]   = useState(false);
  const [loading, setLoading] = useState(false);

  const handleKey = useCallback(async (key) => {
    if (loading) return;
    if (key === 'del') { setPin(p => p.slice(0, -1)); setError(''); return; }

    const newPin = pin + key;
    setPin(newPin);
    setError('');

    if (newPin.length >= 4) {
      setLoading(true);
      const ok = await onSuccess(newPin);
      setLoading(false);
      if (!ok) {
        setShake(true);
        setPin('');
        setError(t('Wrong PIN. Try again.'));
        setTimeout(() => setShake(false), 450);
      }
    }
  }, [pin, loading, onSuccess, t]);

  const keys = ['1','2','3','4','5','6','7','8','9','','0','del'];
  const isAdmin = role === 'admin';
  const badgeBg = isAdmin
    ? 'linear-gradient(145deg, #0d505b, #041b25)'
    : 'linear-gradient(145deg, #fdf8ec, #edd9b0)';
  const badgeBorder = isAdmin
    ? '1.5px solid rgba(235, 198, 118, 0.7)'
    : '1.5px solid rgba(255, 255, 255, 0.85)';

  return (
    <div className="lock-page">
      {/* Header */}
      <div style={{ textAlign: 'center' }}>
        <div style={{
          width: 72, height: 72, borderRadius: 22,
          margin: '0 auto 16px',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: badgeBg,
          border: badgeBorder,
          boxShadow: '0 12px 32px rgba(0, 0, 0, 0.45), 0 0 24px rgba(229, 189, 108, 0.16)',
          transition: 'transform 0.2s',
          transform: loading ? 'scale(0.95)' : 'scale(1)',
        }}>
          {loading ? (
            <span style={{ fontSize: 26 }}>⏳</span>
          ) : isAdmin ? (
            <ShieldCheck size={32} color="#F7DB95" />
          ) : (
            <Eye size={32} color="#06212E" />
          )}
        </div>
        <h2 style={{ fontSize: 22, fontWeight: 800, color: '#FFFFFF', fontFamily: 'var(--font-num)', letterSpacing: '-0.5px' }}>
          {isAdmin ? t('Admin Access') : t('Papa')}
        </h2>
        <p style={{ fontSize: 13, color: 'rgba(226, 232, 240, 0.78)', marginTop: 6, fontWeight: 500 }}>
          {loading ? 'Verifying…' : t('Enter your PIN to continue')}
        </p>
        {error && (
          <p style={{ fontSize: 13, color: '#fb7185', marginTop: 10, fontWeight: 600 }}>
            {error}
          </p>
        )}
      </div>

      {/* PIN Dots */}
      <div className={`pin-dots ${shake ? 'shake' : ''}`}>
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className={`pin-dot ${i < pin.length ? 'filled' : ''}`}
          />
        ))}
      </div>

      {/* Keypad */}
      <div className="keypad">
        {keys.map((key, i) => {
          if (key === '') return <div key={i} className="key key-empty" />;
          if (key === 'del') return (
            <button key={i} className="key del" onClick={() => handleKey('del')} disabled={loading}>
              <Delete size={18} />
            </button>
          );
          return (
            <button
              key={i}
              className="key"
              onClick={() => handleKey(key)}
              disabled={pin.length >= 4 || loading}
            >
              {key}
            </button>
          );
        })}
      </div>

      <button
        onClick={onBack}
        style={{
          marginTop: -6,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '9px 18px',
          borderRadius: 999,
          background: 'rgba(255, 255, 255, 0.06)',
          border: '1px solid rgba(235, 198, 118, 0.3)',
          color: '#F7DB95',
          fontSize: 13,
          fontWeight: 600,
          cursor: 'pointer',
        }}
      >
        <ArrowLeft size={14} /> {t('Back')}
      </button>
    </div>
  );
}
