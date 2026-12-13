import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Fingerprint, ScanFace } from 'lucide-react';
import { useLang } from '../../context/LanguageContext';
import { bioEnable, shouldOfferBio, skipBioOffer } from '../../utils/biometric';
import { whatsNewPending } from './WhatsNew';
import { toast } from './toast';

/**
 * Shown once right after a PIN login (only for the role that just entered its own PIN):
 * "Unlock with fingerprint / face next time?" — turned on for this phone only.
 */
export default function BioOffer({ role }) {
  const { t } = useLang();
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    const check = async () => {
      if (whatsNewPending()) return;                 // wait until the "What's new" card is closed
      if (await shouldOfferBio(role) && live) setTimeout(() => live && setShow(true), 900);
    };
    check();
    window.addEventListener('hk-whatsnew-closed', check);
    return () => { live = false; window.removeEventListener('hk-whatsnew-closed', check); };
  }, [role]);

  if (!show) return null;
  const who = role === 'admin' ? t('Admin') : t('Papa');
  const later = () => { skipBioOffer(role); setShow(false); };
  const turnOn = async () => {
    setBusy(true);
    try {
      if (await bioEnable(role)) { toast(t('Fingerprint / Face unlock is on'), { sub: who }); setShow(false); }
    } catch {
      toast(t('Could not turn on. You can try again from Settings.'));
      skipBioOffer(role); setShow(false);
    } finally { setBusy(false); }
  };

  return createPortal(
    <div className="wn-overlay bio-overlay" onClick={later}>
      <div className="wn-card bio-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={t('Unlock with fingerprint / face')}>
        <div className="wn-glow" aria-hidden="true" />
        <div className="bio-icon" aria-hidden="true">
          <span className="bio-scan" />
          <Fingerprint size={40} strokeWidth={1.6} />
        </div>
        <h2>{role === 'admin' ? t('Lock Admin with your fingerprint') : t('Open faster next time')}</h2>
        <p className="wn-sub">{role === 'admin' ? t('Even someone who knows the PIN cannot open Admin') : t('Use your fingerprint or face instead of the PIN')}</p>
        <ul>
          <li style={{ '--i': 0 }}><span><ScanFace size={18} /></span>{t('Only for')} {who} — {t('on this phone only')}</li>
          <li style={{ '--i': 1 }}><span><Fingerprint size={18} /></span>{role === 'admin' ? t('Extra safe: fingerprint AND PIN, every time') : t('Your PIN will still work')}</li>
        </ul>
        <button className="wn-btn" onClick={turnOn} disabled={busy}>{busy ? t('Checking…') : t('Turn on')}</button>
        <button className="bio-later" onClick={later}>{t('Not now')}</button>
      </div>
    </div>,
    document.body
  );
}
