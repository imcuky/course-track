import React, { useState, useMemo } from 'react';
import { useApp } from '../store';
import { dateKey } from '../i18n';
import { Modal } from '../App';

export default function Calendar() {
  const { assignments, events, locale, t, notify, mutate } = useApp();
  const today = dateKey(new Date());
  const [cursor, setCursor] = useState(() => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), 1); });
  const [day, setDay] = useState(today);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({ title: '', date: today, startTime: '09:00', endTime: '10:00' });

  const lang = locale === 'fr' ? 'fr-FR' : 'en-US';
  const monthLabel = useMemo(() => new Intl.DateTimeFormat(lang, { month: 'long', year: 'numeric' }).format(cursor), [cursor, lang]);
  const weekdays = useMemo(() => Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat(lang, { weekday: 'short' }).format(new Date(2024, 0, 7 + i))), [lang]);

  const byDay = useMemo(() => {
    const m = {}, add = (k, x) => k && (m[k] ||= []).push(x);
    assignments.forEach((a) => add(dateKey(a.dueDate), { kind: 'ass', id: a._id, title: a.title, sub: a.course }));
    events.forEach((e) => add(dateKey(e.start), { kind: 'evt', id: e._id, title: e.title, sub: `${e.startTime || ''}–${e.endTime || ''}`, raw: e }));
    return m;
  }, [assignments, events]);

  const cells = useMemo(() => {
    const y = cursor.getFullYear(), m = cursor.getMonth(), off = new Date(y, m, 1).getDay();
    return Array.from({ length: 42 }, (_, i) => { const dt = new Date(y, m, 1 - off + i); return { key: dateKey(dt), num: dt.getDate(), inMonth: dt.getMonth() === m }; });
  }, [cursor]);

  const open = (evt = null, d = day) => {
    setForm(evt ? { title: evt.title || '', date: dateKey(evt.start), startTime: evt.startTime || '09:00', endTime: evt.endTime || '10:00' } : { title: '', date: d, startTime: '09:00', endTime: '10:00' });
    setModal(evt || 'new');
  };
  const submit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.date || !form.startTime || !form.endTime) return notify(t('fill_req'), 'err');
    if (form.startTime >= form.endTime) return notify(t('bad_time'), 'err');
    const body = { title: form.title.trim(), start: new Date(`${form.date}T${form.startTime}:00`).toISOString(), end: new Date(`${form.date}T${form.endTime}:00`).toISOString(), startTime: form.startTime, endTime: form.endTime };
    await mutate('events', modal === 'new' ? 'POST' : 'PUT', body, modal?._id);
    setModal(null);
  };
  const shift = (n) => setCursor((c) => new Date(c.getFullYear(), c.getMonth() + n, 1));
  const items = byDay[day] || [];

  return (
    <div className="stack">
      <div className="row between wrap-row">
        <div>
          <h1>{t('calendar_view')}</h1>
          <div className="row muted sm"><i className="dot evt" />{t('legend_evt')}<i className="dot ass" />{t('legend_ass')}</div>
        </div>
        <button id="add-event-btn" className="btn primary" onClick={() => open()}>+ {t('add_event')}</button>
      </div>
      <div className="cal-layout">
        <section className="card cal-card">
          <div className="row between cal-bar">
            <h2 className="cap">{monthLabel}</h2>
            <div className="row">
              <button className="btn ghost sm-btn" onClick={() => shift(-1)} aria-label="Previous">‹</button>
              <button className="btn ghost sm-btn" onClick={() => { const n = new Date(); setCursor(new Date(n.getFullYear(), n.getMonth(), 1)); setDay(today); }}>{t('today')}</button>
              <button className="btn ghost sm-btn" onClick={() => shift(1)} aria-label="Next">›</button>
            </div>
          </div>
          <div className="cal-grid cal-wk">{weekdays.map((w) => <span key={w}>{w}</span>)}</div>
          <div className="cal-grid">
            {cells.map((c) => {
              const list = byDay[c.key] || [];
              return (
                <div key={c.key} className={`cal-cell${c.inMonth ? '' : ' dim'}${c.key === today ? ' today' : ''}${c.key === day ? ' sel' : ''}`} onClick={() => setDay(c.key)} onDoubleClick={() => open(null, c.key)}>
                  <div className="cal-num">{c.num}</div>
                  {list.slice(0, 3).map((it) => <span key={`${it.kind}-${it.id}`} className={`cal-pill ${it.kind}`} title={`${it.title} (${it.sub})`} onClick={(e) => { if (it.kind === 'evt') { e.stopPropagation(); open(it.raw); } }}>{it.title}</span>)}
                  {list.length > 3 && <span className="muted xs">+{list.length - 3}</span>}
                </div>
              );
            })}
          </div>
        </section>
        <aside className="card agenda">
          <div className="row between">
            <div><span className="muted sm">{t('agenda')}</span><h3 className="tabular">{day}</h3></div>
            <button className="btn ghost sm-btn" onClick={() => open(null, day)}>+</button>
          </div>
          {!items.length ? <p className="muted">{t('no_day_items')}</p> : (
            <ul className="list">
              {items.map((it) => <li key={`${it.kind}-${it.id}`} className={`ag-item ${it.kind}`} onClick={() => it.kind === 'evt' && open(it.raw)}><b>{it.title}</b><span className="muted sm tabular">{it.sub}</span></li>)}
            </ul>
          )}
        </aside>
      </div>
      <Modal open={!!modal} title={t(modal === 'new' ? 'add_event' : 'edit_event')} onClose={() => setModal(null)}>
        <form className="stack sm-gap" onSubmit={submit}>
          <label className="field">{t('event_title')}<input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></label>
          <label className="field">{t('due_date')}<input className="input" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required /></label>
          <div className="grid2">
            <label className="field">{t('start_time')}<input className="input" type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} required /></label>
            <label className="field">{t('end_time')}<input className="input" type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} required /></label>
          </div>
          <div className="row end">
            {modal && modal !== 'new' && <button type="button" className="btn danger-btn" onClick={async () => { await mutate('events', 'DELETE', null, modal._id); setModal(null); }}>{t('delete_event')}</button>}
            <span className="grow" />
            <button type="button" className="btn ghost" onClick={() => setModal(null)}>{t('cancel')}</button>
            <button type="submit" className="btn primary">{t(modal === 'new' ? 'add' : 'update')}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
