import React, { useEffect, useState } from 'react';
import { WifiOff, Wifi } from 'lucide-react';
import { useLang } from '../../context/LanguageContext';

/** Thin status pill at the top: offline → "showing saved data"; back online → short green confirmation. */
export default function NetBanner() {
  const { t } = useLang();
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  const [back, setBack] = useState(false);
  useEffect(() => {
    let timer;
    const up = () => { setOnline(true); setBack(true); clearTimeout(timer); timer = setTimeout(() => setBack(false), 2600); };
    const down = () => { setOnline(false); setBack(false); };
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => { window.removeEventListener('online', up); window.removeEventListener('offline', down); clearTimeout(timer); };
  }, []);
  if (online && !back) return null;
  return (
    <div className={`net-pill ${online ? 'ok' : 'off'}`} role="status" aria-live="polite">
      {online ? <Wifi size={15} /> : <WifiOff size={15} />}
      <span>{online ? t('Back online — synced') : t('No internet · showing saved data')}</span>
    </div>
  );
}
