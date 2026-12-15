#!/usr/bin/env node
/**
 * Screenshots of each map with the legend and More section expanded.
 * Usage: PORT=3000 node scripts/map-legend-shots.mjs [label]
 */
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const BASE = process.env.SHOTS_BASE_URL ?? `http://127.0.0.1:${process.env.PORT ?? '3000'}`;
const BYPASS = process.env.VERCEL_AUTOMATION_BYPASS_SECRET ?? '';
const COOKIE = process.env.SHOTS_COOKIE ?? '';
const label = (process.argv[2] ?? execSync('git rev-parse --abbrev-ref HEAD', { cwd: ROOT }).toString().trim()).replace(
  /[^a-z0-9._-]+/gi,
  '-',
);
const outDir = path.join(ROOT, '.ui-shots', `map-legend-${label}`);
const maps = [
  { path: '/map/backcountry', name: 'backcountry' },
  { path: '/map/weather', name: 'weather' },
  { path: '/map/fishing', name: 'fishing' },
  { path: '/map/community', name: 'community' },
];

async function expandLegend(page) {
  const legendBtn = page.locator('button', { hasText: /^Legend$/i }).first();
  if (await legendBtn.isVisible()) await legendBtn.click();
  const moreBtn = page.getByRole('button', { name: /more/i }).first();
  if (await moreBtn.isVisible()) await moreBtn.click();
  await page.waitForTimeout(800);
}

async function main() {
  fs.mkdirSync(outDir, { recursive: true });
  const headers = {};
  if (BYPASS) headers['x-vercel-protection-bypass'] = BYPASS;
  if (COOKIE) headers.cookie = COOKIE;

  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, extraHTTPHeaders: headers });
  for (const map of maps) {
    const page = await context.newPage();
    await page.goto(`${BASE}${map.path}`, { waitUntil: 'networkidle', timeout: 120_000 });
    await page.waitForTimeout(3000);
    await expandLegend(page);
    await page.screenshot({ path: path.join(outDir, `${map.name}.desktop.png`), fullPage: false });
    await page.close();
  }
  await browser.close();
  console.log('wrote', outDir);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});