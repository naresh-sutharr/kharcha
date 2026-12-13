import React, { useEffect, useState } from 'react';
import { Shield, Trash2, Languages, Lock, Timer, Database, Download, Bell, Info, ChevronRight, Fingerprint } from 'lucide-react';
import { useAuth, LOCK_TIMEOUT } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useLang } from '../../context/LanguageContext';
import { toCSV, downloadText, todayKey } from '../../utils/finance';
import { toast } from '../shared/toast';
import { bioSupported, bioEnabled, bioEnable, bioDisable } from '../../utils/biometric';

// Fingerprint / Face unlock for one role, on this phone only.
function BioRow({ role, label, t }) {
  const [on, setOn] = useState(() => bioEnabled(role));
  const [ok, setOk] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { bioSupported().then(setOk); }, []);
  const flip = async () => {
    if (busy || !ok) return;
    if (on) { bioDisable(role); setOn(false); toast(t('Fingerprint / Face unlock is off'), { sub: label }); return; }
    setBusy(true);
    try { if (await bioEnable(role)) { setOn(true); toast(t('Fingerprint / Face unlock is on'), { sub: label }); } }
    catch { toast(t('Could not turn on. You can try again from Settings.')); }
    finally { setBusy(false); }
  };
  return (
    <button className="set-row" onClick={flip} disabled={ok === false} aria-pressed={on}>
      <span className="si" style={{ background: 'var(--gold-soft)', color: 'var(--gold-deep)' }}><Fingerprint size={18} /></span>
      <span className="sx">{t('Fingerprint / Face')} · {label}<small>{ok === false ? t('Not available on this phone') : (role === 'admin' ? t('Fingerprint + PIN every time · this phone only') : t('On this phone only · PIN still works'))}</small></span>
      <span className={`switch ${on ? 'on' : ''} ${busy ? 'busy' : ''}`} aria-hidden="true"><i /></span>
    </button>
  );
}

export default function Settings() {
  const { changePin, logout } = useAuth();
  const { transactions, queries, clearAllData, CATEGORIES } = useData();
  const { t, lang, toggleLanguage } = useLang();
  const [form, setForm] = useState({ role: 'admin', oldPin: '', newPin: '', confirmPin: '' });
  const [msg, setMsg] = useState({ text: '', error: false });
  const [pinOpen, setPinOpen] = useState(false);
  const [dangerOpen, setDangerOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');

  // Same PIN logic as before.
  async function handleChangePin() {
    if (form.newPin !== form.confirmPin) { setMsg({ text: 'New PINs do not match', error: true }); return; }
    if (form.newPin.length < 4) { setMsg({ text: 'PIN must be at least 4 digits', error: true }); return; }
    const result = await changePin(form.role, form.oldPin, form.newPin);
    if (result.ok) {
      setMsg({ text: 'PIN updated successfully! ✓', error: false });
      setForm(f => ({ ...f, oldPin: '', newPin: '', confirmPin: '' }));
      toast(t('PIN updated'));
    } else {
      setMsg({ text: result.error, error: true });
    }
  }

  // Existing "clear all" feature kept, behind a typed confirmation.
  function handleClear() {
    if (confirmText !== 'DELETE') return;
    clearAllData();
    logout();
  }

  const exportAll = () => {
    const rows = [...transactions].sort((a, b) => a.date.localeCompare(b.date));
    downloadText(`hisab-kitab_all_${todayKey()}.csv`, toCSV(rows, (id) => (CATEGORIES.find(c => c.id === id) || { label: id }).label));
    toast(t('Backup downloaded'), { sub: `${rows.length} ${t('entries')}` });
  };

  const notifState = typeof Notification === 'undefined' ? t('Not supported') : Notification.permission === 'granted' ? t('On') : Notification.permission === 'denied' ? t('Blocked') : t('Not set');
  const pinInput = (key, label) => (
    <div className="input-group" style={{ marginBottom: 10 }}>
      <label>{label}</label>
      <input className="input" type="password" inputMode="numeric" placeholder="••••" maxLength={6} value={form[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} />
    </div>
  );

  return (
    <div className="page">
      <div className="wrap" style={{ maxWidth: 680 }}>
        <header className="ph"><div><p className="ph-kicker">{t('Admin')}</p><h1 className="ph-title">{t('Settings')}</h1></div></header>

        <div className="set-profile reveal">
          <span className="cc-avatar">HK</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <b style={{ fontFamily: 'var(--font-num)', fontSize: 18 }}>Hisab-Kitab</b>
            <div style={{ fontSize: 12.5, color: 'rgba(226,232,240,.72)' }}>{transactions.length} {t('entries')} · {Object.keys(queries).length} {t('chats')} · {t('synced live')}</div>
          </div>
        </div>

        <p className="set-label">{t('Security')}</p>
        <div className="set-group">
          <button className="set-row" onClick={() => setPinOpen(o => !o)} aria-expanded={pinOpen}>
            <span className="si" style={{ background: 'var(--teal-soft)', color: 'var(--teal)' }}><Shield size={18} /></span>
            <span className="sx">{t('Change PIN')}<small>{t('Admin or Papa')}</small></span>
            <ChevronRight size={18} color="var(--t4)" style={{ transform: pinOpen ? 'rotate(90deg)' : 'none', transition: 'transform .2s' }} />
          </button>
          {pinOpen && (
            <div className="set-body">
              <div className="input-group" style={{ marginBottom: 10 }}>
                <label>{t('Change PIN for')}</label>
                <select className="input" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}>
                  <option value="admin">{t('Admin')}</option>
                  <option value="viewer">{t('Ghar Ka Hisab')} ({t('Papa')})</option>
                </select>
              </div>
              {pinInput('oldPin', t('Current PIN'))}
              {pinInput('newPin', t('New PIN'))}
              {pinInput('confirmPin', t('Confirm New PIN'))}
              {msg.text && <p style={{ fontSize: 13, fontWeight: 600, color: msg.error ? 'var(--expense)' : 'var(--income)', marginBottom: 10 }}>{msg.text}</p>}
              <button className="btn btn-primary btn-full" onClick={handleChangePin}>{t('Update PIN')}</button>
            </div>
          )}
          <BioRow role="admin" label={t('Admin')} t={t} />
          <BioRow role="viewer" label={t('Papa')} t={t} />
          <div className="set-row">
            <span className="si" style={{ background: 'var(--gold-soft)', color: 'var(--gold-deep)' }}><Timer size={18} /></span>
            <span className="sx">{t('Auto-lock')}<small>{t('After inactivity')}</small></span>
            <span className="sv">{Math.round(LOCK_TIMEOUT / 60000)} {t('min')}</span>
          </div>
          <button className="set-row" onClick={logout}>
            <span className="si" style={{ background: 'var(--expense-bg)', color: 'var(--expense)' }}><Lock size={18} /></span>
            <span className="sx">{t('Lock now')}</span>
          </button>
        </div>

        <p className="set-label">{t('Preferences')}</p>
        <div className="set-group">
          <button className="set-row" onClick={toggleLanguage}>
            <span className="si" style={{ background: 'var(--teal-soft)', color: 'var(--teal)' }}><Languages size={18} /></span>
            <span className="sx">{t('Language')}</span>
            <span className="sv">{lang === 'en' ? 'English' : 'हिंदी'}</span>
          </button>
          <div className="set-row">
            <span className="si" style={{ background: 'var(--income-bg)', color: 'var(--income)' }}><Bell size={18} /></span>
            <span className="sx">{t('Notifications')}<small>{t('Papa gets new entries & replies; you get his messages')}</small></span>
            <span className="sv">{notifState}</span>
          </div>
        </div>

        <p className="set-label">{t('Data')}</p>
        <div className="set-group">
          <button className="set-row" onClick={exportAll}>
            <span className="si" style={{ background: 'var(--fixed-bg)', color: 'var(--fixed)' }}><Download size={18} /></span>
            <span className="sx">{t('Download full backup (CSV)')}<small>{t('All entries, every month')}</small></span>
          </button>
          <div className="set-row">
            <span className="si" style={{ background: 'var(--surface-2)', color: 'var(--t2)' }}><Database size={18} /></span>
            <span className="sx">{t('Cloud sync')}<small>{t('Firebase · same data on both phones')}</small></span>
            <span className="sv" style={{ color: 'var(--income)' }}>● {t('Live')}</span>
          </div>
          <div className="set-row">
            <span className="si" style={{ background: 'var(--surface-2)', color: 'var(--t2)' }}><Info size={18} /></span>
            <span className="sx">{t('Version')}</span>
            <span className="sv">2.0 · 2027</span>
          </div>
        </div>

        <p className="set-label" style={{ color: 'var(--expense)' }}>{t('Danger zone')}</p>
        <div className="set-group" style={{ borderColor: 'var(--expense-bdr)' }}>
          <button className="set-row" onClick={() => setDangerOpen(o => !o)} aria-expanded={dangerOpen}>
            <span className="si" style={{ background: 'var(--expense-bg)', color: 'var(--expense)' }}><Trash2 size={18} /></span>
            <span className="sx" style={{ color: 'var(--expense)' }}>{t('Clear all data')}<small>{t('Permanently deletes every entry and chat')}</small></span>
          </button>
          {dangerOpen && (
            <div className="set-body">
              <p style={{ fontSize: 13, color: 'var(--t2)', marginBottom: 10 }}>{t('This cannot be undone. Download a backup first. Type DELETE to confirm.')}</p>
              <input className="input" value={confirmText} onChange={e => setConfirmText(e.target.value)} placeholder="DELETE" autoCapitalize="characters" />
              <button className="btn btn-danger btn-full" style={{ marginTop: 10 }} disabled={confirmText !== 'DELETE'} onClick={handleClear}>{t('Delete everything')}</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
