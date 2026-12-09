import assert from 'node:assert/strict';
import test from 'node:test';
import { mapLegacyRedirects } from './legacy-redirects';

test('legacy redirects send deep links and old weather map to new routes', () => {
  const rules = mapLegacyRedirects();
  assert.ok(rules.some((r) => r.source === '/weather/map' && r.destination === '/map/weather'));
  assert.ok(!rules.some((r) => r.source === '/pins'));
  assert.ok(!rules.some((r) => r.source === '/routes'));
  const pin = rules.find((r) => r.source === '/map' && r.has?.some((h) => h.key === 'pin'));
  assert.equal(pin?.destination, '/map/community');
  const fishing = rules.find(
    (r) => r.source === '/map' && r.has?.some((h) => h.key === 'basemap' && h.value === 'fishing'),
  );
  assert.equal(fishing?.destination, '/map/fishing');
  const fishingStyle = rules.find(
    (r) => r.source === '/map' && r.has?.some((h) => h.key === 'basemap' && h.value === 'fishing-style'),
  );
  assert.equal(fishingStyle?.destination, '/map/fishing');
  const depth = rules.find(
    (r) => r.source === '/map' && r.has?.some((h) => h.key === 'basemap' && h.value === 'depth'),
  );
  assert.equal(depth?.destination, '/map/fishing');
  const backcountry = rules.find(
    (r) => r.source === '/map' && r.has?.some((h) => h.key === 'basemap' && h.value === 'backcountry'),
  );
  assert.equal(backcountry?.destination, '/map/backcountry');
  for (const base of ['satellite', 'topo', 'hybrid']) {
    const rule = rules.find(
      (r) => r.source === '/map' && r.has?.some((h) => h.key === 'basemap' && h.value === base),
    );
    assert.equal(rule?.destination, '/map/community');
  }
  for (const key of ['pin', 'track', 'photo', 'post', 'lng', 'lat', 'zoom']) {
    const rule = rules.find((r) => r.source === '/map' && r.has?.some((h) => h.key === key));
    assert.equal(rule?.destination, '/map/community');
  }
});

test('bare /map is not redirected by legacy rules', () => {
  const rules = mapLegacyRedirects();
  assert.ok(!rules.some((r) => r.source === '/map' && !r.has?.length));
});