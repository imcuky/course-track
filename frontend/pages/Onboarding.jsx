import React from 'react';
import { Link } from '../App';
import { useApp } from '../store';

export default function Onboarding() {
  const { t, stats } = useApp();
  const metrics = [['stat_active', stats.active, '/dashboard', ''], ['stat_done', stats.completed, '/dashboard', 'ok'], ['stat_soon', stats.soon, '/notifications', 'warn'], ['stat_overdue', stats.overdue, '/notifications', stats.overdue ? 'danger' : '']];
  const steps = [['01', 'step1_t', 'step1_d', '/dashboard'], ['02', 'step2_t', 'step2_d', '/calendar'], ['03', 'step3_t', 'step3_d', '/notifications']];
  return (
    <div className="stack lg">
      <section className="card hero">
        <h1>{t('welcome')}</h1>
        <p className="hero-sub">{t('hero_sub')}</p>
        <div className="row wrap-row">
          <Link to="/dashboard" className="btn primary">{t('cta_dashboard')}</Link>
          <Link to="/calendar" className="btn ghost">{t('cta_calendar')}</Link>
        </div>
      </section>
      <section className="grid4">
        {metrics.map(([k, v, to, tone]) => (
          <Link key={k} to={to} className={`card stat ${tone}`}><b className="tabular">{v}</b><span className="muted">{t(k)}</span></Link>
        ))}
      </section>
      <section className="grid3">
        {steps.map(([n, tk, dk, to]) => (
          <Link key={n} to={to} className="card step"><span className="chip">{n}</span><h2>{t(tk)}</h2><p className="muted">{t(dk)}</p></Link>
        ))}
      </section>
    </div>
  );
}
