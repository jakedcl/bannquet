#!/usr/bin/env node
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.SHOTS_BASE_URL ?? `http://127.0.0.1:${process.env.PORT ?? '3000'}`;
const outDir = process.env.DEPTH_SHOTS_DIR ?? '/opt/cursor/artifacts/depth-basemap';

const PLACES = [
  { slug: 'champlain', lng: -73.35, lat: 44.02 },
  { slug: 'winnipesaukee', lng: -71.28, lat: 43.65 },
];
const ZOOMS = [8, 10, 12];

async function main() {
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch({
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader-webgl', '--enable-webgl'],
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

  for (const place of PLACES) {
    for (const zoom of ZOOMS) {
      const url = `${BASE}/map?basemap=depth&lng=${place.lng}&lat=${place.lat}&zoom=${zoom}`;
      await page.goto(url, { waitUntil: 'networkidle', timeout: 120_000 });
      await page.waitForSelector('.maplibregl-canvas', { timeout: 90_000 });
      await page.waitForFunction(
        () => {
          const canvas = document.querySelector('.maplibregl-canvas');
          return Boolean(canvas && canvas.width > 0);
        },
        { timeout: 90_000 },
      );
      await page.waitForTimeout(5000);
      const file = path.join(outDir, `depth-${place.slug}-z${zoom}.png`);
      await page.locator('.maplibregl-canvas').first().screenshot({ path: file });
      console.log('wrote', file);
    }
  }

  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});