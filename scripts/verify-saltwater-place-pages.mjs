#!/usr/bin/env node
/**
 * Verify every saltwater spot row from the API opens its place page (HTTP 200, not redirect).
 * Usage: node scripts/verify-saltwater-place-pages.mjs [baseUrl]
 */
const base = (process.argv[2] ?? 'http://localhost:3000').replace(/\/$/, '');

const payload = await fetch(`${base}/api/fishing/saltwater-places`).then((r) => {
  if (!r.ok) throw new Error(`API ${r.status}`);
  return r.json();
});

const rows = payload.rows ?? [];
const byPrefix = {};
let ok = 0;
let fail = 0;
const failures = [];

const links = [];
for (const row of rows) {
  const prefix = row.id.split('-')[0];
  byPrefix[prefix] = (byPrefix[prefix] || 0) + 1;
  const href = row.href;
  if (href?.startsWith('/fishing/saltwater/place/')) {
    links.push({ id: row.id, url: `${base}${href}` });
  }
}

const concurrency = 24;
let index = 0;
async function worker() {
  while (index < links.length) {
    const i = index++;
    const { id, url } = links[i];
    const res = await fetch(url, { redirect: 'manual' });
    if (res.status >= 200 && res.status < 300) {
      ok += 1;
    } else {
      fail += 1;
      if (failures.length < 20) {
        failures.push({ id, status: res.status, location: res.headers.get('location') });
      }
    }
  }
}
await Promise.all(Array.from({ length: concurrency }, () => worker()));

console.log(JSON.stringify({ totalRows: rows.length, byPrefix, placeLinksChecked: ok + fail, ok, fail, failures }, null, 2));
process.exit(fail > 0 ? 1 : 0);