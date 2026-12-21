import assert from 'node:assert/strict';
import test from 'node:test';
import {
  parseRecBandElevation,
  pickRecBandForPlace,
} from '@/lib/mountain-weather/rec-place-elevation-band';
import type { SourceResult } from '@/lib/mountain-weather/source-types';
import type { RecPlaceSlice } from '@/lib/mountain-weather/rec-types';

function recResult(title: string, sectionMatch: string): SourceResult<RecPlaceSlice> {
  return {
    status: 'ok',
    issuedAt: '2026-01-01T12:00:00Z',
    validFrom: null,
    validTo: null,
    sourceUrl: 'https://example.com/rec',
    data: {
      office: 'GYX',
      sectionMatch,
      sectionMatches: [sectionMatch],
      matchedSectionTitle: title,
      nearbyLabel: null,
      issuanceTime: null,
      productId: null,
      latestIssuanceTime: null,
      notInLatestIssuance: false,
      section: {
        periods: [{ name: 'Today', text: 'Clear.' }],
        bands: [],
        theTitle: title,
        ellipsisTitle: null,
        zoneHeader: null,
        searchText: 'today',
      },
    },
  };
}

test('parseRecBandElevation reads above and between wording', () => {
  assert.deepEqual(parseRecBandElevation('Summits above 4000 feet in northern NH'), {
    kind: 'above',
    minFt: 4000,
  });
  assert.deepEqual(parseRecBandElevation('elevations between 2500 and 4000 feet'), {
    kind: 'between',
    minFt: 2500,
    maxFt: 4000,
  });
});

test('pickRecBandForPlace keeps only the highest qualifying band for the place elevation', () => {
  const above = recResult('Summits Above 4000 Feet', 'Summits Above 4000 Feet');
  const mid = recResult('2500 Feet to 4000 Feet', '2500 Feet to 4000 Feet');
  const list = [mid, above];

  const wash = pickRecBandForPlace(list, 6288);
  assert.equal(wash.length, 1);
  assert.equal(wash[0].data?.matchedSectionTitle, 'Summits Above 4000 Feet');

  const midPeak = pickRecBandForPlace(list, 3200);
  assert.equal(midPeak[0].data?.matchedSectionTitle, '2500 Feet to 4000 Feet');
});