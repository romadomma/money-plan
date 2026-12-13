import { sql } from 'drizzle-orm';
import { integer, numeric, snakeCase, text } from 'drizzle-orm/sqlite-core';

const now = sql`(unixepoch('now'))`;

export const paymentEvents = snakeCase.table('payment_events', {
  createdAt: integer({ mode: 'timestamp' }).notNull().default(now),
  updatedAt: integer({ mode: 'timestamp' })
    .notNull()
    .default(now)
    .$onUpdate(() => new Date()),
  id: integer().primaryKey({ autoIncrement: true }),
  date: text().notNull(),
  amount: numeric({ mode: 'number' }).notNull().default(0),
  isPeriodic: integer({ mode: 'boolean' }).notNull().default(false),
  moveToWorkday: integer({ mode: 'boolean' }).notNull().default(false),
  name: text().notNull(),
  description: text(),
  meta: text({ mode: 'json' })
    .$type<Record<string, unknown>>()
    .notNull()
    .default(sql`(json('{}'))`),
});

export type PaymentEventEntity = typeof paymentEvents.$inferSelect;
export type NewPaymentEvent = Omit<
  typeof paymentEvents.$inferInsert,
  'id' | 'createdAt' | 'updatedAt'
>;
