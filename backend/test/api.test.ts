import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app';
import { createLocalRepo } from '../src/db/repo';

function makeApp() {
  return createApp({ repo: createLocalRepo(), authSecret: 'test-secret-key-32-chars-minimum' });
}

test('health endpoint returns stack metadata', async () => {
  const app = makeApp();
  const res = await app.request('/api/health');
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.ok, true);
  assert.equal(body.stack, 'hono+zod+drizzle');
});

test('auth register/login, multi-user isolation, Zod validation & CRUD', async () => {
  const app = makeApp();

  // Unauthorized blocked
  const unauth = await app.request('/api/bootstrap');
  assert.equal(unauth.status, 401);

  // Register User A & User B
  const regA = await app.request('/api/auth/register', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'alice@uni.edu', name: 'Alice', password: 'password123' }),
  });
  assert.equal(regA.status, 201);
  const { token: tokA } = await regA.json();

  const regB = await app.request('/api/auth/register', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'bob@uni.edu', name: 'Bob', password: 'password123' }),
  });
  const { token: tokB } = await regB.json();

  // Zod validation rejects bad date & invalid event time range
  const badAss = await app.request('/api/assignments', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokA}` },
    body: JSON.stringify({ title: 'Bad', dueDate: 'not-a-date', course: 'CS101', type: 'Lab' }),
  });
  assert.equal(badAss.status, 400);

  const badEvt = await app.request('/api/events', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokA}` },
    body: JSON.stringify({ title: 'Bad', start: '2026-12-14T15:00:00', end: '2026-12-14T14:00:00', startTime: '15:00', endTime: '14:00' }),
  });
  assert.equal(badEvt.status, 400);

  // User A creates assignment
  const created = await app.request('/api/assignments', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokA}` },
    body: JSON.stringify({ title: 'Raft Lab', dueDate: '2026-12-20', course: 'CS-410', type: 'Lab' }),
  });
  assert.equal(created.status, 201);
  const ass = await created.json();
  assert.equal(ass.title, 'Raft Lab');

  // User B cannot see or edit User A's assignment
  const bootB = await (await app.request('/api/bootstrap', { headers: { Authorization: `Bearer ${tokB}` } })).json();
  assert.equal(bootB.assignments.length, 0);

  const hijack = await app.request(`/api/assignments/${ass._id}`, {
    method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokB}` },
    body: JSON.stringify({ completed: true }),
  });
  assert.equal(hijack.status, 404);

  // User A updates & deletes cleanly
  const upd = await app.request(`/api/assignments/${ass._id}`, {
    method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokA}` },
    body: JSON.stringify({ completed: true }),
  });
  assert.equal(upd.status, 200);
  assert.equal((await upd.json()).completed, true);

  const del = await app.request(`/api/assignments/${ass._id}`, {
    method: 'DELETE', headers: { Authorization: `Bearer ${tokA}` },
  });
  assert.equal(del.status, 204);
});

test('demo login seeds starter academic workspace', async () => {
  const app = makeApp();
  const res = await app.request('/api/auth/demo', { method: 'POST' });
  assert.equal(res.status, 200);
  const { token } = await res.json();
  const boot = await (await app.request('/api/bootstrap', { headers: { Authorization: `Bearer ${token}` } })).json();
  assert.ok(boot.assignments.length >= 4);
  assert.ok(boot.events.length >= 2);
});
