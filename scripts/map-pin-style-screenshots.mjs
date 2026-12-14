#!/usr/bin/env node
/**
 * Pin style before/after at z5, z8, z12 on all four host maps.
 * Usage: node scripts/map-pin-style-screenshots.mjs <baseUrl> <outDir> [label]
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');

const BASE = (process.argv[2] ?? 'http://127.0.0.1:3000').replace(/\/$/, '');
const OUT = path.resolve(process.argv[3] ?? '/opt/cursor/artifacts/map-pin-style');
const LABEL = process.argv[4] ?? 'shot';

const LAT = 44.05;
const LNG = -73.85;
const ZOOMS = [5, 8, 12];

const routes = [
  { name: 'community', path: '/map/community' },
  { name: 'weather', path: '/map/weather' },
  { name: 'fishing', path: '/map/fishing' },
  { name: 'backcountry', path: '/map/backcountry' },
];

fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

for (const route of routes) {
  for (const zoom of ZOOMS) {
    const url = `${BASE}${route.path}?lat=${LAT}&lng=${LNG}&zoom=${zoom}`;
    await page.goto(url, { waitUntil: 'networkidle', timeout: 120_000 });
    await page.waitForTimeout(zoom <= 5 ? 2500 : 4000);
    const file = path.join(OUT, `${LABEL}-${route.name}-z${zoom}.png`);
    await page.screenshot({ path: file, fullPage: false });
    console.log(file);
  }
}

await browser.close();