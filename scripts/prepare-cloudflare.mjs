// Run in a fresh Workers Builds checkout. Runtime secrets stay on the Worker.
import { writeFileSync } from 'node:fs';

const databaseId = process.env.D1_DATABASE_ID;
if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(databaseId ?? '')) {
  throw new Error('Set D1_DATABASE_ID in the Cloudflare build environment.');
}

const name = 'dubnightlive';
const domain = 'dubnightlive.me';
const vars = {
  DATABASE_PROVIDER: 'd1',
  VITE_APP_URL: `https://${domain}`,
  VITE_APP_NAME: 'DubNightLive',
  VITE_APP_DESCRIPTION:
    'Free online dubbing game. Pick a short scene, record both voices in your browser and download the finished video.',
  R2_BUCKET_NAME: name,
};

const config = {
  $schema: 'node_modules/wrangler/config-schema.json',
  name,
  compatibility_date: '2026-10-01',
  compatibility_flags: ['nodejs_compat'],
  observability: { enabled: true },
  workers_dev: false,
  preview_urls: false,
  routes: [{ pattern: domain, custom_domain: true }],
  vars,
  d1_databases: [
    {
      binding: 'DB',
      database_name: name,
      database_id: databaseId,
      migrations_dir: 'drizzle',
    },
  ],
  r2_buckets: [{ binding: 'BUCKET', bucket_name: name }],
};

// Refuse to overwrite local settings if run outside of a clean checkout.
writeFileSync('wrangler.jsonc', JSON.stringify(config, null, 2) + '\n', {
  flag: 'wx',
});
writeFileSync(
  '.env.production',
  Object.entries(vars)
    .map(([key, value]) => `${key}=${JSON.stringify(value)}\n`)
    .join(''),
  { flag: 'wx' }
);
