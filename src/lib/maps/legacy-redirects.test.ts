import assert from 'node:assert/strict';
import test from 'node:test';
import { mapLegacyRedirects } from './legacy-redirects';

test('legacy redirects send deep links and old weather map to new routes', () => {
  const rules = mapLegacyRedirects();
  assert.ok(rules.some((r) => r.source === '/weather/map' && r.destination === '/map/weather'));
  assert.ok(rules.some((r) => r.source === '/pins' && r.destination === '/map/community'));
  assert.ok(rules.some((r) => r.source === '/routes' && r.destination === '/map/community'));
  const pin = rules.find((r) => r.source === '/map' && r.has?.some((h) => h.key === 'pin'));
  assert.equal(pin?.destination, '/map/community');
  const fishing = rules.find(
    (r) => r.source === '/map' && r.has?.some((h) => h.key === 'basemap' && h.value === 'fishing'),
  );
  assert.equal(fishing?.destination, '/map/fishing');
});

test('bare /map is not redirected by legacy rules', () => {
  const rules = mapLegacyRedirects();
  assert.ok(!rules.some((r) => r.source === '/map' && !r.has?.length));
});