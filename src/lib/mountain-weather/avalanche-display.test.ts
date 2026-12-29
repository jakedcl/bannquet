import assert from 'node:assert/strict';
import test from 'node:test';
import {
  rankAvalancheCenters,
  avalancheBottomLineTeaser,
  avalancheForecastDiscussionText,
  avalancheSnowProseSplit,
  avalancheProductIsExpired,
  avalancheProductSourceStatus,
  avalancheSnowHeaderBadge,
  avalancheStripWorthy,
  placeHasAvalancheForecastTab,
} from '@/lib/mountain-weather/avalanche-display';
import type { PlaceAvalancheData } from '@/lib/mountain-weather/read-place-avalanche';
import type { AvalancheMapLayerFeature, AvalancheProductBundle } from '@/lib/mountain-weather/avalanche-types';

const MAP: AvalancheMapLayerFeature = {
  productId: 2355,
  zoneName: 'Presidential Range',
  centerId: 'MWAC',
  centerName: 'MWAC',
  offSeason: false,
  travelAdvice: null,
  dangerLabel: 'no rating',
  dangerLevel: -1,
  link: null,
  startDate: null,
  endDate: null,
  state: 'NH',
};

function bundle(overrides: Partial<AvalancheProductBundle>): AvalancheProductBundle {
  return {
    centerId: 'MWAC',
    productId: 2355,
    bulletinId: 1,
    zoneName: 'Presidential Range',
    productType: 'summary',
    author: 'test',
    offSeason: false,
    publishedTime: '2026-12-17T13:12:00+00:00',
    expiresTime: '2026-12-25T10:00:00+00:00',
    lastKnownIssued: '2026-12-17T13:12:00+00:00',
    bottomLine: '<p>Active bulletin.</p>',
    hazardDiscussion: null,
    discussion: null,
    travelAdvice: null,
    dangerLabel: 'no rating',
    dangerLevel: -1,
    dangerBands: [],
    problems: [],
    weatherData: null,
    observations: null,
    extraTopLevel: [],
    forecastZone: null,
    link: null,
    warningProduct: null,
    mapLayer: MAP,
    ...overrides,
  };
}

const STRIP_NOW = Date.parse('2026-12-20T18:00:00+00:00');
const STRIP_EXPIRED = Date.parse('2026-12-26T00:00:00+00:00');

test('strip ignores routine summary bulletins', () => {
  assert.equal(avalancheStripWorthy('ok', bundle({}), STRIP_NOW), false);
});

test('strip surfaces warnings and high danger', () => {
  assert.equal(avalancheStripWorthy('ok', bundle({ warningProduct: { id: 1 } }), STRIP_NOW), true);
  assert.equal(
    avalancheStripWorthy(
      'ok',
      bundle({ dangerLevel: 4, dangerBands: [{ name: 'Alpine', danger: 'high', dangerLevel: 4, color: null, validDay: null }] }),
      STRIP_NOW,
    ),
    true,
  );
  assert.equal(avalancheStripWorthy('ok', bundle({ dangerLevel: 2 }), STRIP_NOW), false);
  assert.equal(avalancheStripWorthy('ok', bundle({ warningProduct: { id: 1 } }), STRIP_EXPIRED), false);
});

test('multi-day summary stays ok while expires_time is in the future', () => {
  const now = Date.parse('2026-12-20T18:00:00+00:00');
  const b = bundle({});
  assert.equal(avalancheProductIsExpired(b, now), false);
  assert.equal(avalancheProductSourceStatus(b, 12, now), 'ok');
});

test('product is stale after expires_time passes', () => {
  const now = Date.parse('2026-12-26T00:00:00+00:00');
  const b = bundle({});
  assert.equal(avalancheProductIsExpired(b, now), true);
  assert.equal(avalancheProductSourceStatus(b, 12, now), 'stale');
});

test('snow header badge uses danger name not bottom line prose', () => {
  const data: PlaceAvalancheData = {
    binding: { centers: ['MWAC'], bindReason: 'test' },
    centers: [
      {
        status: 'ok',
        data: bundle({ dangerLevel: 2, productType: 'forecast' }),
        sourceUrl: 'https://x',
        issuedAt: null,
        validFrom: null,
        validTo: null,
      },
    ],
    avg: null,
  };
  assert.equal(avalancheSnowHeaderBadge(data)?.label, 'Moderate');
  assert.equal(
    avalancheSnowHeaderBadge({
      ...data,
      centers: [{ ...data.centers[0], data: bundle({ bottomLine: '<p>Long paragraph...</p>' }) }],
    })?.label,
    'General bulletin',
  );
});

test('avalancheBottomLineTeaser splits paragraphs and sentences', () => {
  const multi = avalancheBottomLineTeaser('First para.\n\nWelcome back for season two.');
  assert.equal(multi.teaser, 'First para.');
  assert.match(multi.remainder ?? '', /Welcome back/);
  const sentences = avalancheBottomLineTeaser('Line one. Line two is longer.');
  assert.equal(sentences.teaser, 'Line one.');
  assert.equal(sentences.remainder, 'Line two is longer.');
  const discussion = avalancheForecastDiscussionText(
    bundle({
      bottomLine: 'Today is windy. More detail here.',
      hazardDiscussion: 'Hazard notes.',
      dangerLevel: 2,
      productType: 'forecast',
    }),
  );
  assert.match(discussion ?? '', /More detail/);
  assert.match(discussion ?? '', /Hazard notes/);
  const welcome = avalancheBottomLineTeaser('Welcome to DECAF. Snowfields remain limited.');
  assert.equal(welcome.teaser, 'Snowfields remain limited.');
  assert.match(welcome.remainder ?? '', /Welcome to DECAF/);
  const decaf = avalancheSnowProseSplit(
    bundle({
      bottomLine:
        'DEC is piloting its first avalanche forecast for the Adirondack High Peaks Complex for the 2026 – 2027 winter season.',
      hazardDiscussion:
        'There is snow in the high country, and more in the forecast. But there isn\'t enough on the ground yet to warrant an avalanche forecast.',
    }),
  );
  assert.match(decaf.teaser ?? '', /snow in the high country/);
  assert.doesNotMatch(decaf.discussion ?? '', /snow in the high country/);
  assert.match(decaf.discussion ?? '', /piloting its first avalanche forecast/);
  assert.match(decaf.discussion ?? '', /isn.t enough on the ground/);
});

test('placeHasAvalancheForecastTab requires MWAC or NYSAC binding', () => {
  assert.equal(
    placeHasAvalancheForecastTab({
      binding: { centers: ['MWAC'], bindReason: '' },
      centers: [],
      avg: null,
    }),
    true,
  );
  assert.equal(placeHasAvalancheForecastTab(null), false);
});

test('alerts tab puts avalanche first when a bulletin is current, worst danger on top', () => {
  const at = new Date(Date.now() + 86_400_000).toISOString();
  const center = (status: 'ok' | 'stale' | 'error' | 'seasonal-off', data: AvalancheProductBundle | null) => ({
    status, data, issuedAt: null, validFrom: null, validTo: null, sourceUrl: null, error: null,
  }) as unknown as PlaceAvalancheData['centers'][number];
  const base = { expiresTime: at, offSeason: false, warningProduct: null, dangerBands: [], bottomLine: null, hazardDiscussion: null };
  const general = center('ok', bundle({ ...base, productType: 'summary', dangerLevel: null, bottomLine: 'New snow will increase the hazard.' }));
  const rated = center('ok', bundle({ ...base, productType: 'forecast', dangerLevel: 3, bottomLine: 'Dangerous conditions.' }));
  const quiet = center('seasonal-off', bundle({ ...base, offSeason: true, dangerLevel: null }));
  const failed = center('error', null);

  assert.deepEqual(rankAvalancheCenters([general, rated]), { centers: [rated, general], leads: true });
  assert.deepEqual(rankAvalancheCenters([quiet, general]), { centers: [general, quiet], leads: true });
  assert.deepEqual(rankAvalancheCenters([quiet, failed]), { centers: [failed, quiet], leads: true });
  assert.equal(rankAvalancheCenters([quiet, quiet]).leads, false);
});
