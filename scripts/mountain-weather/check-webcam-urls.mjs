#!/usr/bin/env node
/**
 * HEAD-check every viewUrl and embedUrl in config/mountain-weather/webcams.json.
 * Usage: node scripts/mountain-weather/check-webcam-urls.mjs
 * Exits 1 if any operator URL is not HTTP 200 (403 is reported but does not fail).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const config = JSON.parse(fs.readFileSync(path.join(root, 'config/mountain-weather/webcams.json'), 'utf8'));
const UA = 'Mozilla/5.0 (compatible; Bannquet-URL-check/1.0)';

const urls = new Map();
for (const [id, entry] of Object.entries(config.webcams ?? {})) {
  if (entry.viewUrl) urls.set(entry.viewUrl, `${id} viewUrl`);
  if (entry.embedUrl) urls.set(entry.embedUrl, `${id} embedUrl`);
}

async function probe(url) {
  try {
    const res = await fetch(url, { method: 'HEAD', redirect: 'follow', headers: { 'User-Agent': UA } });
    return res;
  } catch (err) {
    if (/youtube\.com\/embed\//.test(url)) {
      return fetch(url, { method: 'GET', redirect: 'follow', headers: { 'User-Agent': UA } });
    }
    throw err;
  }
}

let failed = false;
for (const [url, label] of urls) {
  const res = await probe(url);
  if (res.status === 405) {
    const get = await fetch(url, { method: 'GET', redirect: 'follow', headers: { 'User-Agent': UA } });
    console.log(`${get.status}\t${label}\t${url}`);
    if (get.status !== 200) failed = true;
  } else {
    console.log(`${res.status}\t${label}\t${url}`);
    if (res.status === 403) console.log('  (403 — bot block; verify in a browser)');
    else if (res.status !== 200) failed = true;
  }
}
process.exit(failed ? 1 : 0);