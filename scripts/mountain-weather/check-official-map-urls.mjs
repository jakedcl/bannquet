#!/usr/bin/env node
/**
 * HEAD-check static official map URLs from the catalog (see official-maps/catalog.ts).
 * Usage: npm run check:official-map-urls
 */
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');

// Register ts paths via tsx for catalog import
const { register } = require('tsx/cjs/api');
register();

const { officialMapCatalogForCheck } = require(path.join(root, 'src/lib/mountain-weather/official-maps/catalog.ts'));

const UA = 'Bannquet-URL-check/1.0';
const rows = officialMapCatalogForCheck();
let failed = 0;

for (const row of rows) {
  const urls = row.imageUrlCandidates?.length ? row.imageUrlCandidates : [row.imageUrl];
  let anyOk = false;
  for (const url of urls) {
    const res = await fetch(url, { method: 'HEAD', redirect: 'follow', headers: { 'User-Agent': UA } });
  const status = res.status === 405
    ? (await fetch(url, { method: 'GET', redirect: 'follow', headers: { 'User-Agent': UA } })).status
    : res.status;
    if (status === 200) {
      anyOk = true;
      console.log(`200\t${row.id}\t${url}`);
      break;
    }
  }
  if (!anyOk) {
    failed += 1;
    console.log(`FAIL\t${row.id}\t${urls.join(' | ')}`);
  }
}

process.exit(failed ? 1 : 0);