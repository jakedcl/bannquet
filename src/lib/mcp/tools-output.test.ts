import assert from 'node:assert/strict';
import test from 'node:test';
import { envelope, okResult, STRUCTURED_CONTENT_MAX_BYTES, structuredBytes } from '@/lib/mcp/result';

const fixtures = [
  {
    name: 'search',
    path: '/places/mount-marcy',
    data: { results: [{ id: 'mountain:marcy', kind: 'mountain', name: 'Mount Marcy' }] },
  },
  {
    name: 'nearby',
    path: '/map',
    data: { nearby: { mountain: [{ id: 'mountain:marcy', kind: 'mountain', name: 'Mount Marcy', miles: 1.2 }] } },
  },
  {
    name: 'mountain',
    path: '/places/mount-marcy',
    data: {
      place: { id: 'mount-marcy', name: 'Mount Marcy' },
      discussion: { afd: { office: 'BTV', text: 'Cold and windy on the summits.' } },
      modelAmounts: { source: 'NWS National Blend of Models', modeled: true, snowIn: [{ amount: 1.2, unit: 'in' }] },
    },
  },
  {
    name: 'gauge',
    path: '/fishing/04273500',
    data: { gauges: [{ site: '04273500', name: 'Ausable River', flowCfs: 400, verdict: 'Normal (Calculated)' }] },
  },
  {
    name: 'fishing',
    path: '/fishing/saltwater/place/demo',
    data: { freshwater: [], saltwater: [{ id: 'demo', name: 'Demo', tide: { station: '8510560', nextTides: [] } }] },
  },
  {
    name: 'webcams',
    path: '/places/mount-washington',
    data: { webcams: [{ id: 'mwobs', name: 'MWObs', view: 'link', link: 'https://example.com' }] },
  },
  {
    name: 'snow',
    path: '/places/mount-washington',
    data: { reports: [{ station: 'Pinkham', newSnowIn: 2, snowDepthIn: 12, distanceMi: 4.1 }] },
  },
];

test('each tool fixture stays under the size cap and includes sources and a summary', () => {
  for (const fixture of fixtures) {
    const structured = envelope({
      path: fixture.path,
      sources: [{ name: 'Bannquet', updatedAt: '2026-12-29T18:00:00Z', updatedAgo: '10m ago', status: 'ok' }],
      data: fixture.data,
    });
    const result = okResult(`${fixture.name} summary. ${structured.bannquetUrl}`, structured);
    assert.ok(result.content[0]?.text);
    assert.ok(result.structuredContent.bannquetUrl.startsWith('https://www.bannquet.com'));
    assert.ok(result.structuredContent.sources[0]?.updatedAgo);
    assert.ok(structuredBytes(result.structuredContent) < STRUCTURED_CONTENT_MAX_BYTES, fixture.name);
  }
});
