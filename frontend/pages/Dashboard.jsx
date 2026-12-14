import React, { useState, useMemo, useCallback } from 'react';
import { useApp } from '../store';
import { dateKey } from '../i18n';
import { Modal } from '../App';

const EMPTY = { title: '', dueDate: '', course: '', type: '', detail: '' };
const PAGE = 30;

const TaskItem = React.memo(({ a, today, in7, t, onEdit, onMutate }) => {
  const [editDate, setEditDate] = useState(false);
  const d = dateKey(a.dueDate);
  const tone = a.completed ? 'done' : d && d < today ? 'overdue' : d && d <= in7 ? 'soon' : '';
  return (
    <article className={`card task ${tone}`}>
      <div className="row between">
        <span className="row"><span className="chip">{a.course}</span><span className="tag">{a.type}</span></span>
        <span className="row">
          <button className="icon-btn" onClick={() => onEdit(a)} aria-label={t('edit_ass')}>✎</button>
          <button className="icon-btn danger" onClick={() => onMutate('assignments', 'DELETE', null, a._id)} aria-label={t('del')}>✕</button>
        </span>
      </div>
      <label className="check-row">
        <input type="checkbox" checked={!!a.completed} onChange={() => onMutate('assignments', 'PUT', { completed: !a.completed }, a._id, true)} />
        <span className="task-title">{a.title}</span>
      </label>
      {a.detail && <p className="detail muted">{a.detail}</p>}
      <div className="row between">
        {editDate
          ? <input type="date" className="date-in" value={d} autoFocus onBlur={() => setEditDate(false)} aria-label={t('due_date')} onChange={(e) => { onMutate('assignments', 'PUT', { dueDate: e.target.value }, a._id, true); setEditDate(false); }} />
          : <button type="button" className="date-in row" onClick={() => setEditDate(true)} aria-label={t('due_date')}><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>{d || '—'}</button>}
        {tone && <span className={`pill-sm ${tone}`}>{t(tone === 'done' ? 'completed' : tone === 'overdue' ? 'stat_overdue' : 'stat_soon')}</span>}
      </div>
    </article>
  );
});

export default function Dashboard() {
  const { assignments, stats, t, notify, mutate } = useApp();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [limit, setLimit] = useState(PAGE);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);

  const today = dateKey(new Date()), in7 = dateKey(new Date(Date.now() + 7 * 864e5));
  const pct = stats.total ? Math.round((stats.completed / stats.total) * 100) : 0;

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return assignments.filter((a) => {
      const d = dateKey(a.dueDate);
      if ((filter === 'active' && a.completed) || (filter === 'done' && !a.completed) || (filter === 'overdue' && (a.completed || !d || d >= today))) return false;
      return !q || `${a.title} ${a.course} ${a.type} ${a.detail || ''}`.toLowerCase().includes(q);
    });
  }, [assignments, query, filter, today]);

  const open = useCallback((a = null) => {
    setForm(a ? { title: a.title || '', dueDate: dateKey(a.dueDate), course: a.course || '', type: a.type || '', detail: a.detail || '' } : { ...EMPTY, dueDate: today });
    setEditing(a || 'new');
  }, [today]);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.course.trim() || !form.type.trim() || !form.dueDate) return notify(t('fill_req'), 'err');
    await mutate('assignments', editing === 'new' ? 'POST' : 'PUT', editing === 'new' ? { ...form, completed: false } : form, editing?._id);
    setEditing(null);
  };
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div className="stack">
      <div className="row between wrap-row">
        <div>
          <h1>{t('ass_dashboard')}</h1>
          <div className="row prog-row"><div className="prog"><span style={{ width: `${pct}%` }} /></div><span className="muted sm tabular">{stats.completed}/{stats.total} ({pct}%)</span></div>
        </div>
        <button id="add-assignment-btn" className="btn primary" onClick={() => open()}>+ {t('add_new_ass')}</button>
      </div>
      <div className="row between wrap-row">
        <input className="input search" type="search" value={query} onChange={(e) => { setQuery(e.target.value); setLimit(PAGE); }} placeholder={t('search_ph')} aria-label={t('search_ph')} />
        <div className="row wrap-row">
          {[['all', stats.total], ['active', stats.active], ['done', stats.completed], ['overdue', stats.overdue]].map(([k, n]) => (
            <button key={k} className={`pill${filter === k ? ' active' : ''}`} onClick={() => { setFilter(k); setLimit(PAGE); }}>{t(`filter_${k}`)} <span className="cnt">{n}</span></button>
          ))}
        </div>
      </div>
      {!visible.length ? (
        <div className="card empty"><h3>{t('empty_ass')}</h3><button className="btn primary" onClick={() => open()}>+ {t('add_new_ass')}</button></div>
      ) : (
        <>
          <div className="task-grid">{visible.slice(0, limit).map((a) => <TaskItem key={a._id} a={a} today={today} in7={in7} t={t} onEdit={open} onMutate={mutate} />)}</div>
          {visible.length > limit && <div className="row" style={{ justifyContent: 'center' }}><button className="btn ghost" onClick={() => setLimit((n) => n + PAGE)}>+{visible.length - limit}</button></div>}
        </>
      )}
      <Modal open={!!editing} title={t(editing === 'new' ? 'add_new_ass' : 'edit_ass')} onClose={() => setEditing(null)}>
        <form className="stack sm-gap" onSubmit={submit}>
          <label className="field">{t('ass_title')}<input className="input" value={form.title} onChange={set('title')} required /></label>
          <div className="grid2">
            <label className="field">{t('course')}<input className="input" value={form.course} onChange={set('course')} required /></label>
            <label className="field">{t('task_type')}<input className="input" value={form.type} onChange={set('type')} required /></label>
          </div>
          <label className="field">{t('due_date')}<input className="input" type="date" value={form.dueDate} onChange={set('dueDate')} required /></label>
          <label className="field">{t('task_detail')}<textarea className="input" rows="2" value={form.detail} onChange={set('detail')} /></label>
          <div className="row end">
            <button type="button" className="btn ghost" onClick={() => setEditing(null)}>{t('cancel')}</button>
            <button type="submit" className="btn primary">{t(editing === 'new' ? 'add' : 'save')}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
