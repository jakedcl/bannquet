import assert from 'node:assert/strict';
import test from 'node:test';
import { envelope, okResult, STRUCTURED_CONTENT_MAX_BYTES, structuredBytes } from '@/lib/mcp/result';
import { catalogSaltwaterSpotMayOpen } from '@/lib/fishing/saltwater-spot-catalog';
import { isSearchKind, MCP_SEARCH_KINDS } from '@/lib/mcp/catalog-slim';

test('capEnvelope keeps structured content under the size cap', () => {
  const structured = envelope({
    path: '/places/mount-marcy',
    sources: [{ name: 'National Weather Service', updatedAt: '2026-12-29T18:20:00Z', updatedAgo: '45m ago', status: 'ok' }],
    notes: ['Lake Placid is the nearest station, 9.4 mi away, 3326 ft lower.'],
    data: {
      discussion: { afd: { text: 'x'.repeat(4000) } },
      stations: [{ name: 'Lake Placid' }, { name: 'Whiteface' }],
    },
  });
  const capped = okResult('Mount Marcy.', structured);
  assert.ok(structuredBytes(capped.structuredContent) <= STRUCTURED_CONTENT_MAX_BYTES);
  assert.equal((capped.structuredContent.data as { stations: unknown[] }).stations.length, 2);
});

test('shared envelope stays compact and names the Bannquet link', () => {
  const structured = envelope({
    path: '/places/mount-marcy',
    sources: [{ name: 'National Weather Service', updatedAt: '2026-12-29T18:20:00Z', updatedAgo: '45m ago', status: 'ok' }],
    data: { place: { id: 'mount-marcy', name: 'Mount Marcy' } },
  });
  const result = okResult('Mount Marcy. National Weather Service, 45m ago. https://www.bannquet.com/places/mount-marcy', structured);
  assert.equal(result.structuredContent.bannquetUrl, 'https://www.bannquet.com/places/mount-marcy');
  assert.equal(result.structuredContent.sources[0]?.name, 'National Weather Service');
  assert.ok(result.content[0]?.text.includes('Mount Marcy'));
  assert.ok(structuredBytes(result.structuredContent) < STRUCTURED_CONTENT_MAX_BYTES);
});

test('saltwater gate keeps inland GIS spots closed', () => {
  assert.equal(catalogSaltwaterSpotMayOpen('shore-great-kills', { salinityClass: 'freshwater' }), false);
  assert.equal(catalogSaltwaterSpotMayOpen('ctf-boat_launch-260', { salinityClass: 'freshwater' }), false);
  assert.equal(catalogSaltwaterSpotMayOpen('shore-great-kills', { salinityClass: 'saltwater' }), true);
  assert.equal(catalogSaltwaterSpotMayOpen('not-a-gis-spot', { salinityClass: 'freshwater' }), true);
});

test('search_places result kinds stay on the public catalog list', () => {
  assert.deepEqual([...MCP_SEARCH_KINDS], [
    'mountain',
    'peak',
    'river_gauge',
    'freshwater_spot',
    'saltwater_spot',
    'webcam',
  ]);
  for (const kind of ['post', 'photo', 'pin', 'route', 'member', 'weather_station', 'menu_page', 'place']) {
    assert.equal(isSearchKind(kind), false, kind);
  }
});
