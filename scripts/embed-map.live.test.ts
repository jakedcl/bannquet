import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const PORT = Number(process.env.EMBED_TEST_PORT ?? '3999');
const BASE = process.env.EMBED_TEST_BASE ?? `http://127.0.0.1:${PORT}`;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForServer(url: string, attempts = 60): Promise<void> {
  for (let i = 0; i < attempts; i += 1) {
    try {
      const response = await fetch(url, { redirect: 'manual' });
      if (response.ok || response.status === 404) return;
    } catch {
      /* not up yet */
    }
    await sleep(500);
  }
  throw new Error(`Server did not respond at ${url}`);
}

test('portfolio embed map in iframe (desktop and mobile)', { timeout: 180_000 }, async () => {
  const ownServer = !process.env.EMBED_TEST_BASE;
  let child: ReturnType<typeof spawn> | null = null;
  if (ownServer) {
    child = spawn('npx', ['next', 'start', '-p', String(PORT)], {
      cwd: path.resolve(fileURLToPath(new URL('..', import.meta.url))),
      stdio: 'ignore',
      env: { ...process.env, PORT: String(PORT) },
    });
    await waitForServer(`${BASE}/api/ping`);
  }

  try {
    const homeHeaders = await fetch(`${BASE}/`);
    const embedHeaders = await fetch(`${BASE}/embed/map`);
    assert.equal(homeHeaders.headers.get('x-frame-options'), 'DENY');
    assert.equal(embedHeaders.headers.get('x-frame-options'), null);
    const embedCsp = embedHeaders.headers.get('content-security-policy') ?? '';
    assert.match(embedCsp, /frame-ancestors.*jakedcl\.com/);

    const browser = await chromium.launch();
    for (const { name, width, height } of [
      { name: 'desktop', width: 1280, height: 800 },
      { name: 'mobile', width: 390, height: 844 },
    ]) {
      const context = await browser.newContext({ viewport: { width, height } });
      const page = await context.newPage();
      await page.goto(`${BASE}/embed-map-iframe-test.html`, { waitUntil: 'networkidle' });

      const frame = page.frameLocator('#embed');
      await frame.locator('button', { hasText: 'Conditions' }).waitFor({ timeout: 45_000 });
      await frame.locator('.explore-popup, .maplibregl-popup').first().waitFor({ timeout: 45_000 });

      await frame.locator('button', { hasText: 'Conditions' }).click();
      await frame.locator('button', { hasText: 'Fishing' }).waitFor();
      await frame.locator('button', { hasText: 'Fishing' }).click();
      await frame.locator('button', { hasText: 'Conditions' }).waitFor();

      const requests: string[] = [];
      page.on('request', (request: { url: () => string }) => {
        const url = request.url();
        if (url.includes('fishing') && (url.includes('.pmtiles') || url.includes('pmtiles'))) {
          requests.push(url);
        }
      });
      await page.reload({ waitUntil: 'networkidle' });
      await frame.locator('button', { hasText: 'Fishing' }).waitFor({ timeout: 45_000 });
      if (process.env.NEXT_PUBLIC_FISHING_PMTILES_URL) {
        assert.ok(requests.some((url) => url.includes('pmtiles')), `expected pmtiles request on ${name}`);
      }

      if (name === 'mobile') {
        const canvas = frame.locator('.maplibregl-canvas');
        await canvas.waitFor({ timeout: 10_000 });
        assert.equal(await canvas.count(), 1, 'embed map canvas should mount on mobile');
        await page.locator('p', { hasText: 'Spacer above' }).click();
        const scrollYBefore = await page.evaluate(() => window.scrollY);
        await page.mouse.wheel(0, 420);
        await sleep(300);
        const scrollYAfter = await page.evaluate(() => window.scrollY);
        assert.ok(scrollYAfter > scrollYBefore, 'parent page should scroll when wheel is outside the iframe');
      }

      await context.close();
    }
    await browser.close();
  } finally {
    child?.kill('SIGTERM');
  }
});