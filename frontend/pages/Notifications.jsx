import React, { useState } from 'react';
import { useApp } from '../store';
import { dateKey } from '../i18n';

export default function Notifications() {
  const { overdueAss, upcomingAss, upcomingEvts, mutate, t } = useApp();
  const [expanded, setExpanded] = useState({});
  const sections = [
    ['overdue', 'overd_incomp_ass', 'no_overd_incomp_ass', 'danger', overdueAss, 'ass'],
    ['upcoming', 'upcoming_ass', 'no_upcoming_ass', 'warn', upcomingAss, 'ass'],
    ['events', 'upcoming_events', 'no_upcoming_events', 'evt', upcomingEvts, 'evt'],
  ];

  return (
    <div className="stack">
      <h1>{t('notif_center')}</h1>
      {sections.map(([key, title, empty, tone, items, type]) => {
        const shown = expanded[key] ? items : items.slice(0, 15);
        return (
          <section key={key} className="card notif">
            <header className={`row between notif-hd ${tone}`}>
              <span><i className={`dot ${tone}`} />{t(title)}</span>
              <span className="cnt">{items.length}</span>
            </header>
            {!items.length ? <p className="muted pad">{t(empty)}</p> : (
              <>
                <ul className="list">
                  {shown.map((x) => (
                    <li key={x._id} className="row between notif-row">
                      <div>
                        <b>{x.title}</b>
                        <div className="muted sm tabular">
                          {type === 'ass' ? `${x.course || ''} · ${dateKey(x.dueDate)}` : `${dateKey(x.start)} · ${x.startTime || ''}–${x.endTime || ''}`}
                        </div>
                      </div>
                      {type === 'ass' && <button className="btn ghost sm-btn" onClick={() => mutate('assignments', 'PUT', { completed: true }, x._id, true)}>✓ {t('mark_done')}</button>}
                    </li>
                  ))}
                </ul>
                {items.length > shown.length && (
                  <div className="pad"><button className="btn ghost sm-btn" onClick={() => setExpanded((e) => ({ ...e, [key]: true }))}>+{items.length - shown.length}</button></div>
                )}
              </>
            )}
          </section>
        );
      })}
    </div>
  );
}
