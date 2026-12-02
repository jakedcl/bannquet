#!/usr/bin/env node
/**
 * Before shots on step-1 main (ea4e61a): open legacy layers UI on each map.
 * Run from worktree at ea4e61a with server on BASE (default 3001).
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');

const BASE = (process.argv[2] ?? 'http://127.0.0.1:3001').replace(/\/$/, '');
const OUT = path.resolve(process.argv[3] ?? '/opt/cursor/artifacts/map-layers-step2/before');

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
  await page.goto(`${BASE}${route.path}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(OUT, `${route.name}-before.png`), fullPage: false });
  const layersBtn = page.getByRole('button', { name: /layers|Layers/i }).first();
  if (await layersBtn.count()) {
    await layersBtn.click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(OUT, `${route.name}-layers-open-before.png`), fullPage: false });
    await page.keyboard.press('Escape');
  }
}

await browser.close();
console.log(`Saved before screenshots under ${OUT}`);