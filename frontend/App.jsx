import React, { useEffect, useState, useCallback, createContext, useContext } from 'react';
import { AppProvider, useApp } from './store';
import Onboarding from './pages/Onboarding';
import Dashboard from './pages/Dashboard';
import Calendar from './pages/Calendar';
import Notifications from './pages/Notifications';

const BASE = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
const stripBase = (p) => (BASE && p.startsWith(BASE) ? p.slice(BASE.length) || '/' : p);
const withBase = (p) => `${BASE}${p === '/' ? '/' : p}`;

const NavCtx = createContext({ path: '/', go: () => {} });
export function Link({ to, className = '', activeClass = '', children, ...rest }) {
  const { path, go } = useContext(NavCtx);
  return (
    <a href={withBase(to)} className={`${className}${path === to && activeClass ? ` ${activeClass}` : ''}`}
      onClick={(e) => { if (!e.metaKey && !e.ctrlKey) { e.preventDefault(); go(to); } }} {...rest}>{children}</a>
  );
}

export function Modal({ open, title, onClose, children }) {
  useEffect(() => {
    if (!open) return;
    const fn = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="modal-bg" onClick={onClose} role="dialog" aria-modal="true">
      <div className="card modal" onClick={(e) => e.stopPropagation()}>
        <div className="row between"><h3>{title}</h3><button className="icon-btn" onClick={onClose} aria-label="Close">×</button></div>
        {children}
      </div>
    </div>
  );
}

const BrandMark = () => (
  <span className="mark" aria-hidden="true">
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /><path d="m9 10 2 2 4-4" />
    </svg>
  </span>
);

function AuthGate() {
  const { authAction, notify, t, locale, setLocale } = useApp();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try { await authAction(mode, form); }
    catch (err) { notify(err.message || t('err'), 'err'); }
    finally { setBusy(false); }
  };

  return (
    <div className="auth-wrap">
      <div className="card auth-card">
        <div className="row between">
          <div className="brand row"><BrandMark />CourseTrack</div>
          <div className="lang">{['en', 'fr'].map((c) => <button key={c} type="button" className={locale === c ? 'active' : ''} onClick={() => setLocale(c)}>{c.toUpperCase()}</button>)}</div>
        </div>
        <div>
          <h1>{t(mode === 'login' ? 'sign_in' : 'sign_up')}</h1>
          <p className="muted sm" style={{ margin: '6px 0 0' }}>{t('auth_sub')}</p>
        </div>
        <form className="stack sm-gap" onSubmit={submit}>
          {mode === 'register' && <label className="field">{t('name')}<input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></label>}
          <label className="field">{t('email')}<input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></label>
          <label className="field">{t('password')}<input className="input" type="password" minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required /></label>
          <button type="submit" className="btn primary" disabled={busy}>{t(mode === 'login' ? 'sign_in' : 'sign_up')}</button>
        </form>
        <button type="button" className="btn ghost" disabled={busy} onClick={() => authAction('demo').catch((e) => notify(e.message, 'err'))}>{t('try_demo')}</button>
        <button type="button" className="link-btn" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
          {t(mode === 'login' ? 'switch_up' : 'switch_in')}
        </button>
      </div>
    </div>
  );
}

const PAGES = { '/': Onboarding, '/dashboard': Dashboard, '/calendar': Calendar, '/notifications': Notifications };
const NAV = [['/', 'nav_home'], ['/dashboard', 'nav_dashboard'], ['/calendar', 'nav_calendar'], ['/notifications', 'nav_notifications']];

function Shell() {
  const { user, authReady, signOut, locale, setLocale, t, alertCount, stats, toast } = useApp();
  const [path, setPath] = useState(() => { const p = stripBase(location.pathname); return PAGES[p] ? p : '/'; });
  const go = useCallback((to) => {
    const p = PAGES[to] ? to : '/';
    const full = withBase(p);
    if (full !== location.pathname) history.pushState(null, '', full);
    setPath(p);
  }, []);
  useEffect(() => {
    const pop = () => { const p = stripBase(location.pathname); setPath(PAGES[p] ? p : '/'); };
    window.addEventListener('popstate', pop);
    return () => window.removeEventListener('popstate', pop);
  }, []);

  if (!authReady) return null;
  if (!user) return <>{<AuthGate />}{toast && <div className={`toast ${toast.kind}`} role="status">{toast.msg}</div>}</>;

  const Page = PAGES[path] || Onboarding;
  return (
    <NavCtx.Provider value={{ path, go }}>
      <div className="shell">
        <header className="topbar">
          <div className="wrap row between wrap-row">
            <Link to="/" className="brand row"><BrandMark />CourseTrack</Link>
            <nav className="tabs" aria-label="Primary">
              {NAV.map(([to, k]) => (
                <Link key={to} to={to} className="tab" activeClass="active">
                  {t(k)}{to === '/notifications' && alertCount > 0 && <span className={`badge${stats.overdue ? ' danger' : ''}`}>{alertCount}</span>}
                </Link>
              ))}
            </nav>
            <div className="row">
              <div className="lang" role="group" aria-label="Language">
                {['en', 'fr'].map((c) => <button key={c} type="button" className={locale === c ? 'active' : ''} onClick={() => setLocale(c)}>{c.toUpperCase()}</button>)}
              </div>
              <button type="button" className="btn ghost sm-btn" onClick={() => { signOut(); go('/'); }} title={user.email}>{user.name.split(' ')[0]} · {t('sign_out')}</button>
            </div>
          </div>
        </header>
        <main className="wrap main"><Page /></main>
        {toast && <div className={`toast ${toast.kind}`} role="status">{toast.msg}</div>}
      </div>
    </NavCtx.Provider>
  );
}

export default () => <AppProvider><Shell /></AppProvider>;
