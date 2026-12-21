import test from 'node:test';
import assert from 'node:assert/strict';
import { placeHasSummitForecast, recSummitResults } from './forecast-summit-available';
import type { SourceResult } from './source-types';
import type { RecPlaceSlice } from './rec-types';

function recWithPeriods(): SourceResult<RecPlaceSlice> {
  return {
    status: 'ok',
    issuedAt: '2026-01-01T12:00:00Z',
    validFrom: null,
    validTo: null,
    sourceUrl: 'https://example.com/rec',
    data: {
      office: 'BTV',
      section: {
        periods: [{ name: 'Today', text: 'Clear.' }],
        bands: [],
        theTitle: null,
        ellipsisTitle: null,
        zoneHeader: null,
        searchText: 'today clear',
      },
      sectionMatch: 'test',
      sectionMatches: ['test'],
      matchedSectionTitle: 'test',
      nearbyLabel: null,
      issuanceTime: '2026-01-01T12:00:00Z',
      productId: 'rec-1',
      notInLatestIssuance: false,
      latestIssuanceTime: '2026-01-01T12:00:00Z',
    },
  };
}

test('recSummitResults keeps slices with periods or bands', () => {
  assert.equal(recSummitResults([recWithPeriods()]).length, 1);
  assert.equal(
    recSummitResults([
      { ...recWithPeriods(), status: 'error', data: null },
    ]).length,
    0,
  );
});

test('placeHasSummitForecast is true when REC has narrative periods', () => {
  assert.equal(placeHasSummitForecast([recWithPeriods()], null, null, null), true);
  assert.equal(placeHasSummitForecast(null, null, null, null), false);
});