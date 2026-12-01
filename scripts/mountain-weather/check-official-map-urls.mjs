#!/usr/bin/env node
/**
 * HEAD-check official map image URLs from variant-url (allUrlsForUrlCheck).
 * Usage: npm run check:official-map-urls
 */
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');

const { register } = require('tsx/cjs/api');
register();

const { allUrlsForUrlCheck, sfav2RowsForCheck } = require(
  path.join(root, 'src/lib/mountain-weather/official-maps/variant-url.ts'),
);

const UA = 'Bannquet-URL-check/1.0';

async function discoverSfav2Horizons() {
  const page = 'https://www.nohrsc.noaa.gov/snowfall/';
  const res = await fetch(page, { headers: { 'User-Agent': UA } });
  if (!res.ok) return {};
  const text = await res.text();
  const urls = {};
  const re = /sfav2_CONUS_(06|24|48|72)h_(\d{10})\.png/gi;
  let m;
  while ((m = re.exec(text)) !== null) {
    const horizon = `${m[1]}h`;
    const token = `sfav2_CONUS_${m[1]}h_${m[2]}.png`;
    const yyyymm = m[2].slice(0, 6);
    urls[horizon] = `https://www.nohrsc.noaa.gov/snowfall/data/${yyyymm}/${token}`;
  }
  return urls;
}

const sfav2 = await discoverSfav2Horizons();
const rows = [...allUrlsForUrlCheck(), ...sfav2RowsForCheck(sfav2)];
let failed = 0;

for (const row of rows) {
  const urls = row.imageUrlCandidates?.length ? row.imageUrlCandidates : [row.imageUrl];
  let anyOk = false;
  for (const url of urls) {
    const res = await fetch(url, { method: 'HEAD', redirect: 'follow', headers: { 'User-Agent': UA } });
    const status =
      res.status === 405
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