import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';

/** Retired paths that only exist to permanentRedirect into the hub — not valid redirect targets. */
const RETIRED_WEATHER_DIRECTORY = new Set([
  '/weather/alerts',
  '/weather/radar',
  '/weather/snow',
  '/weather/stations',
  '/weather/webcams',
  '/weather/maps',
  '/weather/conditions',
  '/weather/extremes',
]);

function hubDestinationsFromNextConfig(): string[] {
  const file = fs.readFileSync(path.join(process.cwd(), 'next.config.ts'), 'utf8');
  const destinations: string[] = [];
  const re = /source:\s*["'](\/weather(?:\/conditions|\/extremes|\/maps|\/radar|\/snow|\/alerts|\/stations|\/webcams)?|\/conditions|\/stations|\/webcams|\/alerts)["'][^}]*destination:\s*["']([^"']+)["']/g;
  for (const match of file.matchAll(re)) {
    destinations.push(match[2].split('#')[0]);
  }
  return destinations;
}

test('next.config weather redirects land on the hub, not retired directory pages', () => {
  for (const dest of hubDestinationsFromNextConfig()) {
    const pathOnly = dest.split('?')[0];
    assert.equal(
      RETIRED_WEATHER_DIRECTORY.has(pathOnly),
      false,
      `destination ${dest} must not point at a page that redirects again`,
    );
    if (pathOnly === '/weather') {
      assert.fail(`destination ${dest} must not point at /weather (that page redirects again)`);
    }
    assert.ok(
      pathOnly === '/' || pathOnly.startsWith('/community'),
      `destination ${dest} should be / or community hub`,
    );
  }
});

test('next.config does not send /weather/webcams to stations cameras kind', () => {
  const file = fs.readFileSync(path.join(process.cwd(), 'next.config.ts'), 'utf8');
  assert.equal(file.includes('kind=cameras'), false);
});