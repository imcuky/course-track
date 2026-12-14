import { pgTable, text, boolean, timestamp, index } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const assignments = pgTable('assignments', {
  _id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  dueDate: text('due_date').notNull(),
  course: text('course').notNull(),
  type: text('type').notNull(),
  detail: text('detail').default('').notNull(),
  completed: boolean('completed').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => [index('idx_assignments_user_due').on(t.userId, t.dueDate)]);

export const events = pgTable('events', {
  _id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  start: text('start').notNull(),
  end: text('end').notNull(),
  startTime: text('start_time').notNull(),
  endTime: text('end_time').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => [index('idx_events_user_start').on(t.userId, t.start)]);

export type UserRow = typeof users.$inferSelect;
export type AssignmentRow = typeof assignments.$inferSelect;
export type EventRow = typeof events.$inferSelect;
