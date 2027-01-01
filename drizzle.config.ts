import { defineConfig } from 'drizzle-kit';

import { loadEnvFiles } from './src/lib/env';

loadEnvFiles();

const provider = process.env.DATABASE_PROVIDER || 'sqlite';

const dialectMap: Record<string, 'sqlite' | 'postgresql' | 'mysql' | 'turso'> =
  {
    sqlite: 'sqlite',
    postgres: 'postgresql',
    postgresql: 'postgresql',
    mysql: 'mysql',
    turso: 'turso',
  };

const dialect = dialectMap[provider] || 'sqlite';

// Turso is a remote libsql database: it needs an auth token in addition to the
// libsql:// URL. Other dialects (sqlite/postgres/mysql) use the URL alone.
// D1 uses the SQLite dialect for generation. Only Wrangler applies its
// migrations, so never give Drizzle Kit a fallback local file for D1.
const dbCredentials =
  provider === 'd1'
    ? undefined
    : {
        url: process.env.DATABASE_URL || 'file:data/local.db',
        ...(dialect === 'turso' && {
          authToken: process.env.DATABASE_AUTH_TOKEN,
        }),
      };

export default defineConfig({
  schema: './src/config/db/schema.ts',
  out: './drizzle',
  dialect,
  dbCredentials,
});
