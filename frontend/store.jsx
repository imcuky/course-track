import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { t, dateKey } from './i18n';

const API = import.meta.env.VITE_API_URL || '';
const STANDALONE = import.meta.env.VITE_STANDALONE === '1' && !API;
const Ctx = createContext(null);

const dayOff = (n) => dateKey(new Date(Date.now() + n * 864e5));
const SEED_DB = () => ({
  users: [{ id: 'demo-user', email: 'demo@coursetrack.app', name: 'Alex Student', password: 'demo1234' }],
  assignments: [
    { _id: 'a1', userId: 'demo-user', title: 'Distributed Consensus (Raft) Lab', course: 'CS-410', type: 'Lab', dueDate: dayOff(2), detail: 'Implement leader election & log replication.', completed: false },
    { _id: 'a2', userId: 'demo-user', title: 'Linear Algebra Eigenvalue Problem Set', course: 'MATH-220', type: 'Homework', dueDate: dayOff(-1), detail: 'Sections 5.2–5.4 numerical stability.', completed: false },
    { _id: 'a3', userId: 'demo-user', title: 'HCI Prototype Usability Study', course: 'HCI-315', type: 'Project', dueDate: dayOff(5), detail: 'Synthesize 5 student interviews.', completed: false },
    { _id: 'a4', userId: 'demo-user', title: 'Database Indexing Benchmarks', course: 'CS-340', type: 'Lab', dueDate: dayOff(-3), detail: 'Compare B+ tree vs hash join latency.', completed: true },
  ],
  events: [
    { _id: 'e1', userId: 'demo-user', title: 'CS-410 Systems Seminar', start: `${dayOff(0)}T10:00:00`, end: `${dayOff(0)}T11:30:00`, startTime: '10:00', endTime: '11:30' },
    { _id: 'e2', userId: 'demo-user', title: 'Algorithms Study Group', start: `${dayOff(0)}T14:30:00`, end: `${dayOff(0)}T16:00:00`, startTime: '14:30', endTime: '16:00' },
    { _id: 'e3', userId: 'demo-user', title: 'HCI Design Critique', start: `${dayOff(2)}T13:00:00`, end: `${dayOff(2)}T14:30:00`, startTime: '13:00', endTime: '14:30' },
  ],
});

const localDb = () => {
  try { return JSON.parse(localStorage.getItem('ct_local_db_v3')) || SEED_DB(); }
  catch { return SEED_DB(); }
};
const saveLocalDb = (db) => { try { localStorage.setItem('ct_local_db_v3', JSON.stringify(db)); } catch {} };

async function apiReq(url, method = 'GET', body, token) {
  if (STANDALONE) {
    const db = localDb();
    const uid = token || 'demo-user';
    if (url === '/api/auth/demo') { saveLocalDb(db); const u = db.users[0]; return { token: u.id, user: { id: u.id, email: u.email, name: u.name } }; }
    if (url === '/api/auth/register') {
      if (db.users.some((u) => u.email === body.email.toLowerCase())) throw new Error('Email already registered');
      const u = { id: `u_${Date.now()}`, email: body.email.toLowerCase(), name: body.name, password: body.password };
      db.users.push(u); saveLocalDb(db);
      return { token: u.id, user: { id: u.id, email: u.email, name: u.name } };
    }
    if (url === '/api/auth/login') {
      const u = db.users.find((x) => x.email === body.email.toLowerCase() && x.password === body.password);
      if (!u) throw new Error('Invalid credentials');
      return { token: u.id, user: { id: u.id, email: u.email, name: u.name } };
    }
    if (url === '/api/auth/me') {
      const u = db.users.find((x) => x.id === uid);
      if (!u) throw new Error('Unauthorized');
      return { user: { id: u.id, email: u.email, name: u.name } };
    }
    if (url === '/api/bootstrap') return { assignments: db.assignments.filter((a) => a.userId === uid), events: db.events.filter((e) => e.userId === uid) };
    const m = url.match(/^\/api\/(assignments|events)(?:\/([^/]+))?$/);
    if (m) {
      const [, col, id] = m;
      if (method === 'POST') { const doc = { _id: `${col[0]}_${Date.now()}`, userId: uid, ...body }; db[col].push(doc); saveLocalDb(db); return doc; }
      if (method === 'PUT') { const i = db[col].findIndex((x) => x._id === id && x.userId === uid); if (i >= 0) { db[col][i] = { ...db[col][i], ...body }; saveLocalDb(db); return db[col][i]; } }
      if (method === 'DELETE') { db[col] = db[col].filter((x) => !(x._id === id && x.userId === uid)); saveLocalDb(db); return null; }
    }
    return null;
  }

  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API}${url}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || res.statusText);
  }
  return res.status === 204 ? null : res.json();
}

export function AppProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('ct_token') || (STANDALONE ? 'demo-user' : ''));
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [data, setData] = useState({ assignments: [], events: [] });
  const [locale, setLoc] = useState(() => localStorage.getItem('ct_locale') || 'en');
  const [toast, setToast] = useState(null);
  const dataRef = useRef(data);
  dataRef.current = data;

  const notify = useCallback((msg, kind = 'ok') => {
    const id = Date.now();
    setToast({ id, msg, kind });
    setTimeout(() => setToast((c) => (c?.id === id ? null : c)), 2800);
  }, []);
  const setLocale = useCallback((l) => { setLoc(l); localStorage.setItem('ct_locale', l); }, []);

  const loadWorkspace = useCallback(async (tok) => {
    if (!tok) { setUser(null); setData({ assignments: [], events: [] }); setAuthReady(true); return; }
    try {
      const [{ user: u }, boot] = await Promise.all([apiReq('/api/auth/me', 'GET', null, tok), apiReq('/api/bootstrap', 'GET', null, tok)]);
      setUser(u);
      setData({ assignments: boot.assignments || [], events: boot.events || [] });
    } catch {
      localStorage.removeItem('ct_token');
      setToken(''); setUser(null); setData({ assignments: [], events: [] });
    } finally { setAuthReady(true); }
  }, []);

  useEffect(() => { loadWorkspace(token); }, [token, loadWorkspace]);

  const authAction = useCallback(async (mode, payload) => {
    const res = await apiReq(`/api/auth/${mode}`, 'POST', payload);
    localStorage.setItem('ct_token', res.token);
    setUser(res.user);
    setToken(res.token);
  }, []);

  const signOut = useCallback(() => {
    localStorage.removeItem('ct_token');
    setToken(''); setUser(null); setData({ assignments: [], events: [] });
  }, []);

  const mutate = useCallback(async (col, op, payload, id, silent = false) => {
    const snap = dataRef.current[col];
    try {
      if (op === 'POST') { const doc = await apiReq(`/api/${col}`, 'POST', payload, token); setData((p) => ({ ...p, [col]: [...p[col], doc] })); }
      else if (op === 'PUT') { setData((p) => ({ ...p, [col]: p[col].map((x) => (x._id === id ? { ...x, ...payload } : x)) })); await apiReq(`/api/${col}/${id}`, 'PUT', payload, token); }
      else if (op === 'DELETE') { setData((p) => ({ ...p, [col]: p[col].filter((x) => x._id !== id) })); await apiReq(`/api/${col}/${id}`, 'DELETE', null, token); }
      if (!silent) notify(t(locale, op === 'DELETE' ? 'deleted' : 'saved'));
    } catch (e) { setData((p) => ({ ...p, [col]: snap })); notify(e.message || t(locale, 'err'), 'err'); }
  }, [token, locale, notify]);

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
  const value = useMemo(() => ({
    ...data, ...derived, user, authReady, standalone: STANDALONE, locale, setLocale, toast, notify, mutate, authAction, signOut, t: tr,
  }), [data, derived, user, authReady, locale, setLocale, toast, notify, mutate, authAction, signOut, tr]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useApp = () => useContext(Ctx);
