import React, { useEffect, useState, useCallback, createContext, useContext } from 'react';
import { AppProvider, useApp } from './store';
import Onboarding from './pages/Onboarding';
import Dashboard from './pages/Dashboard';
import Calendar from './pages/Calendar';
import Notifications from './pages/Notifications';

const NavCtx = createContext({ path: '/', go: () => {} });
export function Link({ to, className = '', activeClass = '', children, ...rest }) {
  const { path, go } = useContext(NavCtx);
  return (
    <a href={to} className={`${className}${path === to && activeClass ? ` ${activeClass}` : ''}`}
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

const PAGES = { '/': Onboarding, '/dashboard': Dashboard, '/calendar': Calendar, '/notifications': Notifications };
const NAV = [['/', 'nav_home'], ['/dashboard', 'nav_dashboard'], ['/calendar', 'nav_calendar'], ['/notifications', 'nav_notifications']];

function Shell() {
  const { locale, setLocale, t, alertCount, stats, toast } = useApp();
  const [path, setPath] = useState(() => (PAGES[location.pathname] ? location.pathname : '/'));
  const go = useCallback((to) => { const p = PAGES[to] ? to : '/'; if (p !== location.pathname) history.pushState(null, '', p); setPath(p); }, []);
  useEffect(() => {
    const pop = () => setPath(PAGES[location.pathname] ? location.pathname : '/');
    window.addEventListener('popstate', pop);
    return () => window.removeEventListener('popstate', pop);
  }, []);

  const Page = PAGES[path] || Onboarding;
  return (
    <NavCtx.Provider value={{ path, go }}>
      <div className="shell">
        <header className="topbar">
          <div className="wrap row between wrap-row">
            <Link to="/" className="brand row">
              <span className="mark" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /><path d="m9 10 2 2 4-4" />
                </svg>
              </span>
              CourseTrack
            </Link>
            <nav className="tabs" aria-label="Primary">
              {NAV.map(([to, k]) => (
                <Link key={to} to={to} className="tab" activeClass="active">
                  {t(k)}{to === '/notifications' && alertCount > 0 && <span className={`badge${stats.overdue ? ' danger' : ''}`}>{alertCount}</span>}
                </Link>
              ))}
            </nav>
            <div className="lang" role="group" aria-label="Language">
              {['en', 'fr'].map((c) => <button key={c} type="button" className={locale === c ? 'active' : ''} onClick={() => setLocale(c)}>{c.toUpperCase()}</button>)}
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
