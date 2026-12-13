import { useBackHandler } from './utils/backStack';
import React, { useState, useEffect, useRef, useCallback, lazy, Suspense } from 'react';
import { useAuth } from './context/AuthContext';
import { useData } from './context/DataContext';
import { useLang } from './context/LanguageContext';
import RoleSelect from './components/RoleSelect';
import LockScreen from './components/LockScreen';
import BottomNav from './components/shared/BottomNav';
import { Skeleton } from './components/shared/ui';
import { Toaster, toast } from './components/shared/toast';
import { useChatUnread } from './components/shared/useChatUnread';

import { notifyPapaAppOpen } from './utils/notify';

import PushNotificationManager from './components/shared/PushNotificationManager';
import NetBanner from './components/shared/NetBanner';
import WhatsNew from './components/shared/WhatsNew';
import BioOffer from './components/shared/BioOffer';
import { setViewMonth } from './utils/viewMonth';

// Dashboards load with the app; other screens are separate chunks, prefetched when idle.
import AdminDashboard from './components/admin/AdminDashboard';
import ViewerDashboard from './components/viewer/ViewerDashboard';

const loadFeed     = () => import('./components/admin/TransactionFeed');
const loadInsights = () => import('./components/shared/Insights');
const loadQueries  = () => import('./components/admin/QueryThread');
const loadSettings = () => import('./components/admin/Settings');
const loadAsk      = () => import('./components/viewer/AllViewerQueries');

const TransactionFeed  = lazy(loadFeed);
const Insights         = lazy(loadInsights);
const QueryThread      = lazy(loadQueries);
const Settings         = lazy(loadSettings);
const AllViewerQueries = lazy(loadAsk);

function ScreenFallback() {
  return (
    <div className="page" aria-busy="true">
      <div className="wrap" style={{ paddingTop: 28 }}>
        <Skeleton h={12} w={110} />
        <Skeleton h={28} w={200} style={{ marginTop: 10 }} />
        <div className="card card-pad" style={{ marginTop: 22, display: 'grid', gap: 14 }}>
          {[0, 1, 2, 3, 4].map(i => (
            <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <Skeleton h={40} w={40} r={13} />
              <div style={{ flex: 1 }}><Skeleton h={13} w="60%" /><Skeleton h={10} w="35%" style={{ marginTop: 8 }} /></div>
              <Skeleton h={14} w={64} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Shows an in-app alert (and a system notification if the app is in the background) for new incoming chat messages. */
function useIncomingMessages(role, convs, onOpen) {
  const { t } = useLang();
  const known = useRef(null);
  useEffect(() => {
    if (!role) { known.current = null; return; }
    const me = role === 'admin' ? 'admin' : 'viewer';
    const keys = new Set();
    const fresh = [];
    for (const c of convs) {
      for (const m of c.thread) {
        const k = `${c.tx.id}|${m.time}|${m.from}`;
        keys.add(k);
        if (known.current && !known.current.has(k) && m.from !== me) fresh.push({ m, tx: c.tx });
      }
    }
    known.current = keys;
    if (!fresh.length) return;
    const { m, tx } = fresh[fresh.length - 1];
    const who = me === 'admin' ? t('Papa') : t('Reply');
    toast(`${who}: ${m.text || '📷 Photo'}`, { type: 'message', sub: tx.note || '', onClick: onOpen });
    if (document.hidden && typeof Notification !== 'undefined' && Notification.permission === 'granted' && navigator.serviceWorker) {
      navigator.serviceWorker.ready.then(reg => reg.showNotification(`💬 ${who}`, { body: m.text || '📷 Photo', tag: `chat-${tx.id}`, icon: '/logo.jpeg' })).catch(() => {});
    }
  }, [convs, role, onOpen, t]);
}

export default function App() {
  const { role, loginAsAdmin, loginAsViewer, loginWithBiometric, logout } = useAuth();
  const { loading } = useData();
  const [pendingRole, setPendingRole] = useState(null); // role being unlocked
  const [activeTab, setActiveTab] = useState('dashboard');
  const unread = useChatUnread(role === 'admin' ? 'admin' : 'viewer');
  const openChats = useCallback(() => setActiveTab('queries'), []);
  useIncomingMessages(role && !loading ? role : null, unread.convs, openChats);

  // Notify admin when papa opens the app
  useEffect(() => {
    if (role === 'viewer') {
      notifyPapaAppOpen();
    }
  }, [role]);

  // Warm up the other screens once a dashboard is showing.
  useEffect(() => {
    if (!role) return undefined;
    const loaders = role === 'admin' ? [loadFeed, loadInsights, loadQueries, loadSettings] : [loadFeed, loadAsk];
    const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 1200));
    const cancel = window.cancelIdleCallback || clearTimeout;
    const id = idle(() => loaders.forEach(l => l().catch(() => {})));
    return () => cancel(id);
  }, [role]);

  // Each login starts on the current month.
  useEffect(() => { const d = new Date(); setViewMonth({ y: d.getFullYear(), m: d.getMonth() }); }, [role]);

  // Match the phone's status-bar colour to the top of the current screen (no light strip above dark screens).
  useEffect(() => {
    const top = role === 'admin' && activeTab === 'dashboard' ? '#0d2f40' : '#06222e';
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', top));
  }, [role, activeTab]);

  // Phone Back: from any section go back to the dashboard; from the PIN screen back to role select.
  useBackHandler(!!role && activeTab !== 'dashboard', () => setActiveTab('dashboard'));
  useBackHandler(!role && !!pendingRole, () => setPendingRole(null));

  // Not logged in — show role select or lock screen
  if (!role) {
    if (!pendingRole) return <><NetBanner /><RoleSelect onSelectRole={r => { setPendingRole(r); setActiveTab('dashboard'); }} /></>;
    return (
      <><NetBanner /><LockScreen
        role={pendingRole}
        onSuccess={async (pin) => {
          const ok = pendingRole === 'admin' ? await loginAsAdmin(pin) : await loginAsViewer(pin);
          return ok;
        }}
        onBiometric={() => loginWithBiometric(pendingRole)}
        onBack={() => setPendingRole(null)}
      /></>
    );
  }

  function renderScreen() {
    if (role === 'admin') {
      if (activeTab === 'dashboard') return <AdminDashboard onTabChange={setActiveTab} />;
      if (activeTab === 'transactions') return <TransactionFeed />;
      if (activeTab === 'fixed') return <TransactionFeed isFixedOnly={true} />;
      if (activeTab === 'insights') return <Insights />;
      if (activeTab === 'queries') return <QueryThread />;
      if (activeTab === 'settings') return <Settings />;
    }
    if (role === 'viewer') {
      if (activeTab === 'dashboard') return <ViewerDashboard onTabChange={setActiveTab} />;
      if (activeTab === 'transactions') return <TransactionFeed isViewer={true} />;
      if (activeTab === 'fixed') return <TransactionFeed isViewer={true} isFixedOnly={true} />;
      if (activeTab === 'queries') return <AllViewerQueries />;
    }
    return null;
  }

  return (
    <div className={`app-shell role-${role}`}>
      <BottomNav role={role} active={activeTab} onChange={setActiveTab} queryCount={unread.total} onLock={logout} />
      <main className="app-main">
        <PushNotificationManager role={role} visible={activeTab === 'dashboard'} />
        <Suspense fallback={<ScreenFallback />}>
          <div className="screen" key={activeTab} data-tab={activeTab}>
            {renderScreen()}
          </div>
        </Suspense>
      </main>
      <NetBanner />
      <WhatsNew role={role} />
      <BioOffer key={role} role={role} />
      <Toaster />
    </div>
  );
}
