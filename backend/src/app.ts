import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { secureHeaders } from 'hono/secure-headers';
import { z } from 'zod';
import { hashPassword, verifyPassword, signToken, verifyToken, type TokenPayload } from './auth';
import type { Repo } from './db/repo';

const registerSchema = z.object({
  email: z.string().trim().email().max(120).transform((s) => s.toLowerCase()),
  name: z.string().trim().min(1).max(60),
  password: z.string().min(6).max(100),
});

const loginSchema = z.object({
  email: z.string().trim().email().transform((s) => s.toLowerCase()),
  password: z.string().min(1),
});

const assignmentCreateSchema = z.object({
  title: z.string().trim().min(1).max(200),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  course: z.string().trim().min(1).max(60),
  type: z.string().trim().min(1).max(40),
  detail: z.string().max(1000).optional().default(''),
  completed: z.boolean().optional().default(false),
});

const assignmentPatchSchema = assignmentCreateSchema.partial().refine((o) => Object.keys(o).length > 0, 'Empty update');

const timeRe = /^\d{2}:\d{2}$/;
const eventBase = z.object({
  title: z.string().trim().min(1).max(200),
  start: z.string().min(10),
  end: z.string().min(10),
  startTime: z.string().regex(timeRe),
  endTime: z.string().regex(timeRe),
});
const eventCreateSchema = eventBase.refine((e) => e.startTime < e.endTime, { message: 'endTime must be after startTime' });
const eventPatchSchema = eventBase.partial().refine((e) => !e.startTime || !e.endTime || e.startTime < e.endTime, {
  message: 'endTime must be after startTime',
});

export interface AppConfig {
  repo: Repo;
  authSecret: string;
  corsOrigin?: string;
}

const dayOffset = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

export function createApp({ repo, authSecret, corsOrigin = '*' }: AppConfig) {
  const app = new Hono<{ Variables: { user: TokenPayload } }>();
  const bootCache = new Map<string, string>();

  app.use('*', secureHeaders());
  app.use('/api/*', cors({ origin: corsOrigin, allowHeaders: ['Content-Type', 'Authorization'], allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'] }));

  app.onError((err, c) => {
    if (err instanceof z.ZodError) return c.json({ error: 'Validation failed', issues: err.flatten().fieldErrors }, 400);
    return c.json({ error: err.message || 'Internal Server Error' }, 500);
  });

  app.get('/api/health', (c) => c.json({ ok: true, stack: 'hono+zod+drizzle', storage: repo.driver }));

  // --- Auth routes ---
  app.post('/api/auth/register', async (c) => {
    const input = registerSchema.parse(await c.req.json());
    if (await repo.findUserByEmail(input.email)) return c.json({ error: 'Email already registered' }, 409);
    const user = await repo.createUser({ id: crypto.randomUUID(), email: input.email, name: input.name, passwordHash: await hashPassword(input.password) });
    const token = await signToken({ sub: user.id, email: user.email, name: user.name }, authSecret);
    return c.json({ token, user: { id: user.id, email: user.email, name: user.name } }, 201);
  });

  app.post('/api/auth/login', async (c) => {
    const input = loginSchema.parse(await c.req.json());
    const user = await repo.findUserByEmail(input.email);
    if (!user || !(await verifyPassword(input.password, user.passwordHash))) return c.json({ error: 'Invalid credentials' }, 401);
    const token = await signToken({ sub: user.id, email: user.email, name: user.name }, authSecret);
    return c.json({ token, user: { id: user.id, email: user.email, name: user.name } });
  });

  app.post('/api/auth/demo', async (c) => {
    const email = 'demo@coursetrack.app';
    let user = await repo.findUserByEmail(email);
    if (!user) {
      user = await repo.createUser({ id: 'demo-user', email, name: 'Alex Student', passwordHash: await hashPassword('demo1234') });
      await Promise.all([
        repo.createAssignment(user.id, { title: 'Distributed Consensus (Raft) Lab', course: 'CS-410', type: 'Lab', dueDate: dayOffset(2), detail: 'Implement leader election & log replication.', completed: false }),
        repo.createAssignment(user.id, { title: 'Linear Algebra Eigenvalue Problem Set', course: 'MATH-220', type: 'Homework', dueDate: dayOffset(-1), detail: 'Sections 5.2–5.4 numerical stability.', completed: false }),
        repo.createAssignment(user.id, { title: 'HCI Prototype Usability Study', course: 'HCI-315', type: 'Project', dueDate: dayOffset(5), detail: 'Synthesize 5 student interviews.', completed: false }),
        repo.createAssignment(user.id, { title: 'Database Indexing Benchmarks', course: 'CS-340', type: 'Lab', dueDate: dayOffset(-3), detail: 'Compare B+ tree vs hash join latency.', completed: true }),
        repo.createEvent(user.id, { title: 'CS-410 Systems Seminar', start: `${dayOffset(0)}T10:00:00`, end: `${dayOffset(0)}T11:30:00`, startTime: '10:00', endTime: '11:30' }),
        repo.createEvent(user.id, { title: 'Algorithms Study Group', start: `${dayOffset(0)}T14:30:00`, end: `${dayOffset(0)}T16:00:00`, startTime: '14:30', endTime: '16:00' }),
      ]);
    }
    const token = await signToken({ sub: user.id, email: user.email, name: user.name }, authSecret);
    return c.json({ token, user: { id: user.id, email: user.email, name: user.name } });
  });

  // --- Auth guard for user-scoped routes ---
  app.use('/api/*', async (c, next) => {
    if (c.req.path === '/api/health' || c.req.path.startsWith('/api/auth/')) return next();
    const hdr = c.req.header('Authorization') || '';
    const token = hdr.startsWith('Bearer ') ? hdr.slice(7) : '';
    const payload = token ? await verifyToken(token, authSecret) : null;
    if (!payload) return c.json({ error: 'Unauthorized' }, 401);
    c.set('user', payload);
    return next();
  });

  app.get('/api/auth/me', async (c) => {
    const hdr = c.req.header('Authorization') || '';
    const payload = hdr.startsWith('Bearer ') ? await verifyToken(hdr.slice(7), authSecret) : null;
    if (!payload) return c.json({ error: 'Unauthorized' }, 401);
    return c.json({ user: { id: payload.sub, email: payload.email, name: payload.name } });
  });

  app.get('/api/bootstrap', async (c) => {
    const uid = c.get('user').sub;
    const hit = bootCache.get(uid);
    if (hit) return c.body(hit, 200, { 'Content-Type': 'application/json' });
    const [assignments, events] = await Promise.all([repo.listAssignments(uid), repo.listEvents(uid)]);
    const body = JSON.stringify({ assignments, events });
    bootCache.set(uid, body);
    return c.body(body, 200, { 'Content-Type': 'application/json' });
  });

  // --- Assignments CRUD ---
  app.get('/api/assignments', async (c) => c.json(await repo.listAssignments(c.get('user').sub)));
  app.post('/api/assignments', async (c) => {
    const uid = c.get('user').sub;
    const doc = await repo.createAssignment(uid, assignmentCreateSchema.parse(await c.req.json()));
    bootCache.delete(uid);
    return c.json(doc, 201);
  });
  app.put('/api/assignments/:id', async (c) => {
    const uid = c.get('user').sub;
    const doc = await repo.updateAssignment(uid, c.req.param('id'), assignmentPatchSchema.parse(await c.req.json()));
    if (!doc) return c.json({ error: 'Not found' }, 404);
    bootCache.delete(uid);
    return c.json(doc);
  });
  app.delete('/api/assignments/:id', async (c) => {
    const uid = c.get('user').sub;
    if (!(await repo.deleteAssignment(uid, c.req.param('id')))) return c.json({ error: 'Not found' }, 404);
    bootCache.delete(uid);
    return c.body(null, 204);
  });

  // --- Events CRUD ---
  app.get('/api/events', async (c) => c.json(await repo.listEvents(c.get('user').sub)));
  app.post('/api/events', async (c) => {
    const uid = c.get('user').sub;
    const doc = await repo.createEvent(uid, eventCreateSchema.parse(await c.req.json()));
    bootCache.delete(uid);
    return c.json(doc, 201);
  });
  app.put('/api/events/:id', async (c) => {
    const uid = c.get('user').sub;
    const doc = await repo.updateEvent(uid, c.req.param('id'), eventPatchSchema.parse(await c.req.json()));
    if (!doc) return c.json({ error: 'Not found' }, 404);
    bootCache.delete(uid);
    return c.json(doc);
  });
  app.delete('/api/events/:id', async (c) => {
    const uid = c.get('user').sub;
    if (!(await repo.deleteEvent(uid, c.req.param('id')))) return c.json({ error: 'Not found' }, 404);
    bootCache.delete(uid);
    return c.body(null, 204);
  });

  return app;
}
