import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { Redirect } from 'next/dist/lib/load-custom-routes';
import {
  MAP_LEGACY_BASEMAP_DESTINATIONS,
  MAP_LEGACY_COMMUNITY_QUERY_KEYS,
  MAP_LEGACY_PRESET_QUERY_KEY,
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

function queryRecord(search: string): Record<string, string> {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const out: Record<string, string> = {};
  for (const [key, value] of params) out[key] = value;
  return out;
}

/** Mirrors Next.js: a redirect matches when all `has` and `missing` query conditions hold. */
export function redirectRuleMatches(rule: Redirect, pathname: string, search: string): boolean {
  if (rule.source !== pathname) return false;
  const query = queryRecord(search);
  for (const cond of rule.has ?? []) {
    if (cond.type !== 'query') continue;
    if (!(cond.key in query)) return false;
    if (cond.value !== undefined && query[cond.key] !== cond.value) return false;
  }
  for (const cond of rule.missing ?? []) {
    if (cond.type !== 'query') continue;
    if (cond.key in query && query[cond.key] !== '') return false;
  }
  return true;
}

export function firstMatchingMapRedirect(
  rules: ReturnType<typeof mapLegacyRedirects>,
  pathname: string,
  search: string,
): Redirect | undefined {
  return rules.find((rule) => redirectRuleMatches(rule, pathname, search));
}

/** After Next applies `destination` it merges the request query; simulate the second hop. */
export function mergedLocationAfterRedirect(rule: Redirect, requestSearch: string): string {
  const destUrl = new URL(rule.destination, 'https://example.test');
  const merged = new URLSearchParams(destUrl.searchParams);
  const incoming = new URLSearchParams(requestSearch.startsWith('?') ? requestSearch.slice(1) : requestSearch);
  for (const [key, value] of incoming) {
    if (!merged.has(key)) merged.set(key, value);
  }
  const qs = merged.toString();
  return `${destUrl.pathname}${qs ? `?${qs}` : ''}`;
}

function assertNoSecondHop(pathname: string, search: string) {
  const rules = mapLegacyRedirects();
  const first = firstMatchingMapRedirect(rules, pathname, search);
  if (!first) return;
  const after = mergedLocationAfterRedirect(first, search);
  const path = after.split('?')[0] ?? '/map';
  const afterSearch = after.includes('?') ? `?${after.split('?')[1]}` : '';
  const second = firstMatchingMapRedirect(rules, path, afterSearch);
  assert.equal(
    second,
    undefined,
    `redirect loop: ${pathname}${search} → ${after} → ${second?.destination ?? '?'}`,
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

  test('/map query rules only run when preset is missing', () => {
    const rules = mapLegacyRedirects();
    for (const key of MAP_LEGACY_COMMUNITY_QUERY_KEYS) {
      const rule = ruleForMapQuery(rules, key);
      assert.ok(rule?.missing?.some((m) => m.type === 'query' && m.key === MAP_LEGACY_PRESET_QUERY_KEY));
    }
    for (const value of Object.keys(MAP_LEGACY_BASEMAP_DESTINATIONS)) {
      const rule = ruleForMapQuery(rules, 'basemap', value);
      assert.ok(rule?.missing?.some((m) => m.type === 'query' && m.key === MAP_LEGACY_PRESET_QUERY_KEY));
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

  test('lat/lng deep links with layers= are not rewritten to preset=community', () => {
    const rules = mapLegacyRedirects();
    assert.equal(
      firstMatchingMapRedirect(rules, '/map', '?lat=44.1&lng=-73.9&zoom=11.5&layers=photos,route-activity:hike'),
      undefined,
    );
  });

  test('no redirect loop for legacy /map community query keys', () => {
    assertNoSecondHop('/map', '?lat=44.1&lng=-73.9&zoom=10');
    assertNoSecondHop('/map', '?pin=abc');
    assertNoSecondHop('/map', '?track=route-1');
    assertNoSecondHop('/map', '?photo=abc');
    assertNoSecondHop('/map', '?post=abc');
  });

  test('no redirect loop for legacy /map basemap values', () => {
    assertNoSecondHop('/map', '?basemap=fishing');
    assertNoSecondHop('/map', '?basemap=backcountry');
    assertNoSecondHop('/map', '?basemap=topo');
  });

  test('preset URLs do not redirect again when lat or photo is present', () => {
    const rules = mapLegacyRedirects();
    assert.equal(firstMatchingMapRedirect(rules, '/map', '?preset=hike'), undefined);
    assert.equal(firstMatchingMapRedirect(rules, '/map', '?preset=fish&photo=abc'), undefined);
    assert.equal(firstMatchingMapRedirect(rules, '/map', '?preset=weather&lat=44&lng=-73'), undefined);
    assert.equal(firstMatchingMapRedirect(rules, '/map', '?preset=community'), undefined);
  });

  test('backcountry path keeps hike preset when layers and lat are present (simulated merge)', () => {
    const rules = mapLegacyRedirects();
    const rule = rules.find((r) => r.source === '/map/backcountry');
    assert.ok(rule);
    const search = '?layers=trails&lat=44.1&lng=-73.9&zoom=11';
    const after = mergedLocationAfterRedirect(rule!, search);
    assert.ok(after.includes('preset=hike'), after);
    assert.ok(after.includes('layers=trails'), after);
    const path = after.split('?')[0] ?? '/map';
    const afterSearch = after.includes('?') ? `?${after.split('?')[1]}` : '';
    assert.equal(firstMatchingMapRedirect(rules, path, afterSearch), undefined);
  });

  test('fishing path keeps fish preset when photo is present (simulated merge)', () => {
    const rules = mapLegacyRedirects();
    const rule = rules.find((r) => r.source === '/map/fishing');
    assert.ok(rule);
    const after = mergedLocationAfterRedirect(rule!, '?photo=abc');
    assert.ok(after.includes('preset=fish'), after);
    assert.ok(after.includes('photo=abc'), after);
    assert.equal(
      firstMatchingMapRedirect(rules, '/map', after.includes('?') ? `?${after.split('?')[1]}` : ''),
      undefined,
    );
  });
});