import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { t, dateKey } from './i18n';

const API = import.meta.env.VITE_API_URL || '';
const Ctx = createContext(null);
const req = async (url, method = 'GET', body) => {
  const res = await fetch(`${API}${url}`, { method, headers: body ? { 'Content-Type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined });
  if (!res.ok) throw new Error(res.statusText);
  return method === 'DELETE' ? null : res.json();
};

export function AppProvider({ children }) {
  const [data, setData] = useState({ assignments: [], events: [] });
  const [locale, setLoc] = useState(() => localStorage.getItem('ct_locale') || 'en');
  const [toast, setToast] = useState(null);
  const dataRef = useRef(data);
  dataRef.current = data;

  const notify = useCallback((msg, kind = 'ok') => {
    const id = Date.now();
    setToast({ id, msg, kind });
    setTimeout(() => setToast((c) => (c?.id === id ? null : c)), 2600);
  }, []);
  const setLocale = useCallback((l) => { setLoc(l); localStorage.setItem('ct_locale', l); }, []);

  useEffect(() => {
    Promise.resolve(!API && window.__boot ? window.__boot : req('/api/bootstrap'))
      .then((d) => d && setData({ assignments: d.assignments || [], events: d.events || [] })).catch(() => {});
  }, []);

  const mutate = useCallback(async (col, op, payload, id, silent = false) => {
    const snap = dataRef.current[col];
    try {
      if (op === 'POST') { const doc = await req(`/api/${col}`, 'POST', payload); setData((p) => ({ ...p, [col]: [...p[col], doc] })); }
      else if (op === 'PUT') { setData((p) => ({ ...p, [col]: p[col].map((x) => (x._id === id ? { ...x, ...payload } : x)) })); await req(`/api/${col}/${id}`, 'PUT', payload); }
      else if (op === 'DELETE') { setData((p) => ({ ...p, [col]: p[col].filter((x) => x._id !== id) })); await req(`/api/${col}/${id}`, 'DELETE'); }
      if (!silent) notify(t(locale, op === 'DELETE' ? 'deleted' : 'saved'));
    } catch { setData((p) => ({ ...p, [col]: snap })); notify(t(locale, 'err'), 'err'); }
  }, [locale, notify]);

  const derived = useMemo(() => {
    const today = dateKey(new Date()), in7 = dateKey(new Date(Date.now() + 7 * 864e5));
    const upcomingAss = [], overdueAss = [];
    let completed = 0;
    for (const a of data.assignments) {
      if (a.completed) { completed++; continue; }
      const d = dateKey(a.dueDate);
      if (d && d < today) overdueAss.push(a);
      else if (d && d <= in7) upcomingAss.push(a);
    }
    const upcomingEvts = data.events.filter((e) => { const d = dateKey(e.start); return d && d >= today && d <= in7; });
    return {
      upcomingAss, overdueAss, upcomingEvts,
      stats: { total: data.assignments.length, completed, active: data.assignments.length - completed, soon: upcomingAss.length, overdue: overdueAss.length },
      alertCount: overdueAss.length + upcomingAss.length + upcomingEvts.length,
    };
  }, [data]);

  const tr = useCallback((k) => t(locale, k), [locale]);
  const value = useMemo(() => ({ ...data, ...derived, locale, setLocale, toast, notify, mutate, t: tr }), [data, derived, locale, setLocale, toast, notify, mutate, tr]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useApp = () => useContext(Ctx);
