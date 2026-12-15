/**
 * Unified /map legend screenshots (desktop + phone).
 * Usage: PORT=3000 node scripts/unified-map-legend-shots.mjs
 */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');

const PORT = process.env.PORT ?? '3000';
const BASE = `http://127.0.0.1:${PORT}`;
const outDir = process.env.OUT_DIR ?? '/opt/cursor/artifacts/unified-map-legend';
mkdirSync(outDir, { recursive: true });

async function openLegend(page) {
  const legendBtn = page.getByRole('button', { name: /legend/i }).first();
  await legendBtn.waitFor({ state: 'visible', timeout: 60_000 });
  await legendBtn.click();
  await page.waitForTimeout(400);
}

async function main() {
  const browser = await chromium.launch();
  const desktop = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await desktop.goto(`${BASE}/map`, { waitUntil: 'networkidle', timeout: 120_000 });
  await openLegend(desktop);
  await desktop.screenshot({ path: path.join(outDir, 'legend-desktop.png') });

  const phone = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
  });
  await phone.goto(`${BASE}/map`, { waitUntil: 'networkidle', timeout: 120_000 });
  await openLegend(phone);
  await phone.screenshot({ path: path.join(outDir, 'legend-phone.png') });

  const noPreset = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await noPreset.goto(`${BASE}/map`, { waitUntil: 'networkidle', timeout: 120_000 });
  await noPreset.screenshot({ path: path.join(outDir, 'hub-no-preset-buttons.png') });

  await browser.close();
  console.log('Saved to', outDir);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});