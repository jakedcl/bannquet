#!/usr/bin/env node
/**
 * Capture layers-panel open state on each map route (requires next start + Playwright).
 * Usage: node scripts/map-layers-screenshots.mjs [baseUrl] [outDir]
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');

const BASE = (process.argv[2] ?? 'http://127.0.0.1:3000').replace(/\/$/, '');
const OUT = path.resolve(process.argv[3] ?? '/opt/cursor/artifacts/map-layers-step2');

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
  const layersBtn = page.getByRole('button', { name: 'Map layers' });
  if (await layersBtn.count()) {
    await layersBtn.click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(OUT, `${route.name}-layers-open.png`), fullPage: false });
    await page.keyboard.press('Escape');
  }
}

await browser.close();
console.log(`Saved ${routes.length * 2} screenshots under ${OUT}`);