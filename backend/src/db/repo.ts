import { and, eq } from 'drizzle-orm';
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { users, assignments, events, type UserRow, type AssignmentRow, type EventRow } from './schema';

export type AssignmentInput = Omit<AssignmentRow, '_id' | 'userId' | 'createdAt'>;
export type EventInput = Omit<EventRow, '_id' | 'userId' | 'createdAt'>;

export interface Repo {
  driver: 'postgres' | 'local';
  findUserByEmail(email: string): Promise<UserRow | null>;
  createUser(u: Omit<UserRow, 'createdAt'>): Promise<UserRow>;
  listAssignments(userId: string): Promise<AssignmentRow[]>;
  createAssignment(userId: string, data: AssignmentInput): Promise<AssignmentRow>;
  updateAssignment(userId: string, id: string, patch: Partial<AssignmentInput>): Promise<AssignmentRow | null>;
  deleteAssignment(userId: string, id: string): Promise<boolean>;
  listEvents(userId: string): Promise<EventRow[]>;
  createEvent(userId: string, data: EventInput): Promise<EventRow>;
  updateEvent(userId: string, id: string, patch: Partial<EventInput>): Promise<EventRow | null>;
  deleteEvent(userId: string, id: string): Promise<boolean>;
}

export function createPgRepo(databaseUrl: string): Repo {
  const db = drizzle(neon(databaseUrl));
  return {
    driver: 'postgres',
    async findUserByEmail(email) {
      const [row] = await db.select().from(users).where(eq(users.email, email)).limit(1);
      return row ?? null;
    },
    async createUser(u) {
      const [row] = await db.insert(users).values(u).returning();
      return row;
    },
    listAssignments: (userId) => db.select().from(assignments).where(eq(assignments.userId, userId)),
    async createAssignment(userId, data) {
      const [row] = await db.insert(assignments).values({ _id: crypto.randomUUID(), userId, ...data }).returning();
      return row;
    },
    async updateAssignment(userId, id, patch) {
      const [row] = await db.update(assignments).set(patch)
        .where(and(eq(assignments._id, id), eq(assignments.userId, userId))).returning();
      return row ?? null;
    },
    async deleteAssignment(userId, id) {
      const rows = await db.delete(assignments)
        .where(and(eq(assignments._id, id), eq(assignments.userId, userId))).returning({ _id: assignments._id });
      return rows.length > 0;
    },
    listEvents: (userId) => db.select().from(events).where(eq(events.userId, userId)),
    async createEvent(userId, data) {
      const [row] = await db.insert(events).values({ _id: crypto.randomUUID(), userId, ...data }).returning();
      return row;
    },
    async updateEvent(userId, id, patch) {
      const [row] = await db.update(events).set(patch)
        .where(and(eq(events._id, id), eq(events.userId, userId))).returning();
      return row ?? null;
    },
    async deleteEvent(userId, id) {
      const rows = await db.delete(events)
        .where(and(eq(events._id, id), eq(events.userId, userId))).returning({ _id: events._id });
      return rows.length > 0;
    },
  };
}

interface LocalData { users: UserRow[]; assignments: AssignmentRow[]; events: EventRow[] }

export function createLocalRepo(initial?: Partial<LocalData>, onSave?: (data: LocalData) => void): Repo {
  const data: LocalData = {
    users: initial?.users ? [...initial.users] : [],
    assignments: initial?.assignments ? [...initial.assignments] : [],
    events: initial?.events ? [...initial.events] : [],
  };
  const persist = () => onSave?.(data);

  return {
    driver: 'local',
    async findUserByEmail(email) { return data.users.find((u) => u.email === email) ?? null; },
    async createUser(u) {
      const row: UserRow = { ...u, createdAt: new Date() };
      data.users.push(row); persist(); return row;
    },
    async listAssignments(userId) { return data.assignments.filter((a) => a.userId === userId); },
    async createAssignment(userId, input) {
      const row: AssignmentRow = { _id: crypto.randomUUID(), userId, ...input, createdAt: new Date() };
      data.assignments.push(row); persist(); return row;
    },
    async updateAssignment(userId, id, patch) {
      const idx = data.assignments.findIndex((a) => a._id === id && a.userId === userId);
      if (idx < 0) return null;
      data.assignments[idx] = { ...data.assignments[idx], ...patch };
      persist(); return data.assignments[idx];
    },
    async deleteAssignment(userId, id) {
      const before = data.assignments.length;
      data.assignments = data.assignments.filter((a) => !(a._id === id && a.userId === userId));
      if (data.assignments.length < before) { persist(); return true; }
      return false;
    },
    async listEvents(userId) { return data.events.filter((e) => e.userId === userId); },
    async createEvent(userId, input) {
      const row: EventRow = { _id: crypto.randomUUID(), userId, ...input, createdAt: new Date() };
      data.events.push(row); persist(); return row;
    },
    async updateEvent(userId, id, patch) {
      const idx = data.events.findIndex((e) => e._id === id && e.userId === userId);
      if (idx < 0) return null;
      data.events[idx] = { ...data.events[idx], ...patch };
      persist(); return data.events[idx];
    },
    async deleteEvent(userId, id) {
      const before = data.events.length;
      data.events = data.events.filter((e) => !(e._id === id && e.userId === userId));
      if (data.events.length < before) { persist(); return true; }
      return false;
    },
  };
}
