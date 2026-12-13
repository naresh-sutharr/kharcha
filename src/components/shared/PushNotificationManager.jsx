import React, { useEffect, useState } from 'react';
import { BellRing, X } from 'lucide-react';
import { db } from '../../utils/firebase';
import { doc, setDoc } from 'firebase/firestore';
import { useLang } from '../../context/LanguageContext';

const PUBLIC_KEY = 'BNC1YDmTGe5iizK2wu3yFPbunos2VV2ztmNjAT5r4GhfC0NLrGs8BsIrUy4W7JpG6lEO1DJmuAjwoUZzgHi4nQc';

function urlB64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding)
    .replace(/\-/g, '+')
    .replace(/_/g, '/');
  
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

const DISMISS_KEY = 'hk-push-dismissed';
const supported = () => typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const recentlyDismissed = () => {
  try { return Date.now() - Number(localStorage.getItem(DISMISS_KEY) || 0) < 7 * 864e5; } catch { return false; }
};

/* Papa only. A small dismissible card above the bottom bar — never a strip at the top of the screen.
   Hidden where push is not supported (e.g. iPhone Safari outside the installed app) or already blocked. */
export default function PushNotificationManager({ role, visible = true }) {
  const { t } = useLang();
  const [subscribed, setSubscribed] = useState(false);
  const [dismissed, setDismissed] = useState(recentlyDismissed);

  useEffect(() => {
    if (role !== 'viewer') return;
    
    // Only ask if not already subscribed
    async function checkSubscription() {
      if (!('serviceWorker' in navigator) || !('PushManager' in window)) return;
      
      const registration = await navigator.serviceWorker.ready;
      const existingSub = await registration.pushManager.getSubscription();
      if (existingSub) {
        setSubscribed(true);
        // Ensure it's in firestore
        await saveSubscriptionToFirestore(existingSub);
      }
    }
    
    checkSubscription();
  }, [role]);

  async function saveSubscriptionToFirestore(subscription) {
    try {
      await setDoc(doc(db, 'users', 'papa'), {
        pushSubscription: JSON.parse(JSON.stringify(subscription))
      }, { merge: true });
    } catch (e) {
      console.error('Error saving subscription', e);
    }
  }

  async function subscribe() {
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') return alert('Notifications blocked!');

      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlB64ToUint8Array(PUBLIC_KEY)
      });

      await saveSubscriptionToFirestore(subscription);
      setSubscribed(true);
      alert('Notifications Enabled! 🎉');
    } catch (e) {
      console.error('Push subscription failed:', e);
      alert('Error enabling notifications');
    }
  }

  if (role !== 'viewer' || subscribed || dismissed || !visible || !supported() || Notification.permission === 'denied') return null;

  const later = () => {
    try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch { /* ignore */ }
    setDismissed(true);
  };

  return (
    <div className="push-card no-print" role="dialog" aria-label={t('Turn on notifications for new entries & replies')}>
      <span className="push-ic"><BellRing size={18} /></span>
      <span className="push-txt">{t('Turn on notifications for new entries & replies')}</span>
      <button className="push-allow" onClick={subscribe}>{t('Allow')}</button>
      <button className="push-x" onClick={later} aria-label={t('Later')}><X size={16} /></button>
    </div>
  );
}
