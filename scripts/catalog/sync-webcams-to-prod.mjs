/**
 * @deprecated Use `npm run catalog:sync-webcams` (runs on every Vercel build). This wrapper stays for one-off runs with PROD_URL.
 * Upsert all webcams from repo JSON into catalog_webcams + entries/places (no deletes).
 * Usage: PROD_URL=... node scripts/catalog/sync-webcams-to-prod.mjs
 */
import { spawnSync } from 'node:child_process';

const prodUrl = process.env.PROD_URL;
if (!prodUrl) {
  console.error('Set PROD_URL (or use npm run catalog:sync-webcams with DATABASE_URL_UNPOOLED)');
  process.exit(1);
}

const result = spawnSync('npm', ['run', 'catalog:sync-webcams'], {
  stdio: 'inherit',
  env: { ...process.env, DATABASE_URL_UNPOOLED: prodUrl, DATABASE_URL: prodUrl },
});
process.exit(result.status ?? 1);