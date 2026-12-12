import { defineConfig } from 'drizzle-kit';

const url = process.env.DB_FILE ?? 'data/money-plan.sqlite';

export default defineConfig({
  dialect: 'sqlite',
  schema: './src/api/db/schema.ts',
  out: './drizzle',
  dbCredentials: {
    url,
  },
});
