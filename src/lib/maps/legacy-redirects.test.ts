import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  MAP_LEGACY_BASEMAP_DESTINATIONS,
  MAP_LEGACY_COMMUNITY_QUERY_KEYS,
  mapLegacyRedirects,
} from './legacy-redirects';

function ruleForMapQuery(
  rules: ReturnType<typeof mapLegacyRedirects>,
  key: string,
  value?: string,
) {
  return rules.find(
    (r) =>
      r.source === '/map'
      && r.has?.length === 1
      && r.has[0]?.type === 'query'
      && r.has[0]?.key === key
      && (value === undefined || r.has[0]?.value === value),
  );
}

describe('map legacy redirects', () => {
  test('maps every documented basemap value to the right map type', () => {
    const rules = mapLegacyRedirects();
    for (const [value, destination] of Object.entries(MAP_LEGACY_BASEMAP_DESTINATIONS)) {
      const rule = ruleForMapQuery(rules, 'basemap', value);
      assert.ok(rule, `missing basemap=${value}`);
      assert.equal(rule!.destination, destination);
    }
  });

  test('maps each community deep-link query key to /map with the community preset', () => {
    const rules = mapLegacyRedirects();
    for (const key of MAP_LEGACY_COMMUNITY_QUERY_KEYS) {
      const rule = ruleForMapQuery(rules, key);
      assert.ok(rule, `missing ?${key}=`);
      assert.equal(rule!.destination, '/map?preset=community');
    }
  });

  test('redirects legacy map type paths to /map presets', () => {
    const rules = mapLegacyRedirects();
    assert.ok(rules.some((r) => r.source === '/map/backcountry' && r.destination === '/map?preset=hike'));
    assert.ok(rules.some((r) => r.source === '/map/fishing' && r.destination === '/map?preset=fish'));
    assert.ok(rules.some((r) => r.source === '/map/weather' && r.destination === '/map?preset=weather'));
    assert.ok(rules.some((r) => r.source === '/map/community' && r.destination === '/map?preset=community'));
  });

  test('redirects the old weather map URL', () => {
    const rules = mapLegacyRedirects();
    assert.ok(rules.some((r) => r.source === '/weather/map' && r.destination === '/map?preset=weather'));
    assert.ok(!rules.some((r) => r.source === '/pins'));
    assert.ok(!rules.some((r) => r.source === '/routes'));
  });

  test('bare /map is not redirected by legacy rules', () => {
    const rules = mapLegacyRedirects();
    assert.ok(!rules.some((r) => r.source === '/map' && !r.has?.length));
  });
});