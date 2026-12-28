import assert from 'node:assert/strict';
import test from 'node:test';
import { afdKeyMessagesDisplayLines } from '@/lib/mountain-weather/afd-key-messages';
import type { BaselineForecast } from '@/lib/mountain-weather/baseline-forecast';
import { buildForecastWords, datePeriods } from '@/lib/mountain-weather/forecast-words';
import { dayPartEt, forecastDayKey } from '@/lib/mountain-weather/forecast-matrix';
import type { MtnPointBundle } from '@/lib/mountain-weather/mtn-point-types';
import type { RecPlaceSlice, RecSection } from '@/lib/mountain-weather/rec-types';
import type { SourceResult } from '@/lib/mountain-weather/source-types';
import bindings from '../../../config/mountain-weather/source-bindings.json';
import places from '../../../config/mountain-weather/places.json';

const place = { name: 'Dix Mountain', elevationFt: 4857 };
const issued = '2026-12-27T19:15:00Z'; // Sunday 2:15 PM ET
const ok = { status: 'ok' as const, validFrom: null, validTo: null, sourceUrl: 'https://example.com' };

const baseline = {
  forecastPeriods: [
    ['Tonight', '2026-12-27T18:00:00-05:00'],
    ['Monday', '2026-12-28T06:00:00-05:00'],
    ['Monday Night', '2026-12-28T18:00:00-05:00'],
    ['Tuesday', '2026-12-29T06:00:00-05:00'],
  ].map(([name, startTime]) => ({ name, startTime, temperature: 20, detailedForecast: `General ${name}.` })),
} as unknown as BaselineForecast;

const mtn = (names: string[]): SourceResult<MtnPointBundle> => ({
  ...ok,
  issuedAt: issued,
  data: {
    loc: 'DIX',
    office: 'BTV',
    enhanced: null,
    standard: { elevationFt: 4857, narratives: names.map((name) => ({ name, text: `Summit ${name}.` })) },
  } as unknown as MtnPointBundle,
});

const rec = (section: Partial<RecSection>): SourceResult<RecPlaceSlice>[] => [
  {
    ...ok,
    issuedAt: '2026-12-28T00:33:00Z',
    data: {
      office: 'ALY',
      matchedSectionTitle: 'Mid Hudson River Recreational Forecast',
      section: { periods: [], bands: [], ...section },
    } as unknown as RecPlaceSlice,
  },
];

const at = (iso: string) => Date.parse(iso);
const shown = (w: ReturnType<typeof buildForecastWords>) => w.periods.map((p) => p.text);

test('the mountain forecast replaces the general one and keeps its later periods', () => {
  const words = buildForecastWords({
    place, baseline, mtnPoint: mtn(['TONIGHT', 'MONDAY', 'MONDAY NIGHT', 'TUESDAY']), nowMs: at('2026-12-27T20:00:00-05:00'),
  });
  assert.equal(words.mountain?.label, 'Dix Mountain, 4,857 ft');
  assert.deepEqual(shown(words), ['Summit TONIGHT.', 'Summit MONDAY.', 'Summit MONDAY NIGHT.', 'Summit TUESDAY.']);
  assert.equal(words.periods[2].name, 'Monday Night');
});

test('a two-period mountain forecast is filled from the general one, marked as general', () => {
  const words = buildForecastWords({ place, baseline, mtnPoint: mtn(['TONIGHT', 'MONDAY']), nowMs: at('2026-12-27T20:00:00-05:00') });
  assert.deepEqual(shown(words), ['Summit TONIGHT.', 'Summit MONDAY.', 'General Monday Night.']);
  assert.deepEqual(words.periods.map((p) => p.general), [false, false, true]);
});

test('periods that are over are dropped, and a bulletin with none left is not credited', () => {
  const next = { place, baseline, mtnPoint: mtn(['TONIGHT', 'MONDAY']) };
  assert.equal(shown(buildForecastWords({ ...next, nowMs: at('2026-12-28T05:00:00-05:00') }))[0], 'Summit TONIGHT.');
  assert.equal(shown(buildForecastWords({ ...next, nowMs: at('2026-12-28T09:00:00-05:00') }))[0], 'Summit MONDAY.');
  const old = buildForecastWords({ ...next, nowMs: at('2026-12-28T19:00:00-05:00') });
  assert.equal(old.mountain, null);
  assert.deepEqual(shown(old), ['General Monday Night.', 'General Tuesday.']);
});

test('table-style bulletins read as sentences, in date order with later written periods', () => {
  const words = buildForecastWords({
    place,
    baseline,
    rec: rec({
      bands: [{ label: 'MONDAY', fields: { 'Max Temperature': 'Around 40', Wind: 'North 5 to 15 knots', Weather: 'Rain', Dew: null } }],
      periods: [{ name: 'TUESDAY', text: 'Mostly cloudy.\nRain likely.' }],
    }),
    nowMs: at('2026-12-27T20:00:00-05:00'),
  });
  assert.equal(words.mountain?.label, 'Mid Hudson River');
  assert.deepEqual(shown(words), [
    'General Tonight.', 'Rain. High around 40. Wind north 5 to 15 knots.', 'General Monday Night.', 'Mostly cloudy. Rain likely.',
  ]);
});

test('period names get dates, including holidays and after midnight', () => {
  assert.deepEqual(datePeriods(['THURSDAY', 'THURSDAY NIGHT', 'NEW YEARS DAY'], issued), [
    { date: '2026-12-31', night: false }, { date: '2026-12-31', night: true }, { date: '2027-01-01', night: false },
  ]);
  // Issued 1:30 AM Monday: the night still going on is Sunday's.
  assert.deepEqual(datePeriods(['REST OF TONIGHT', 'MONDAY'], '2026-12-28T06:30:00Z'), [
    { date: '2026-12-27', night: true }, { date: '2026-12-28', night: false },
  ]);
  assert.deepEqual(datePeriods(['TODAY', 'TONIGHT'], '2026-12-28T09:30:00Z'), [
    { date: '2026-12-28', night: false }, { date: '2026-12-28', night: true },
  ]);
});

test('key messages numbered "1)" split like "1."', () => {
  assert.equal(afdKeyMessagesDisplayLines('1) Snow above\n1500 feet.\n\n2) Rain in valleys.').length, 2);
});

test('a town keeps its own forecast, with the summits above it alongside', () => {
  const nowMs = at('2026-12-27T20:00:00-05:00');
  const [band] = rec({ periods: [{ name: 'MONDAY', text: 'Summits obscured.' }] });
  const summits = [{ ...band, data: { ...band.data!, matchedSectionTitle: 'Top Of Mount Katahdin' } }];
  const town = { name: 'Millinocket', elevationFt: 400, isBase: true };
  const words = buildForecastWords({ place: town, baseline, rec: summits, nowMs });
  assert.deepEqual(shown(words), ['General Tonight.', 'General Monday.', 'General Monday Night.']);
  assert.deepEqual(words.periods.map((p) => p.above), [undefined, 'Summits obscured.', undefined]);
  // An area forecast that covers the place itself still leads.
  assert.equal(shown(buildForecastWords({ place: town, baseline, rec: [band], nowMs }))[1], 'Summits obscured.');
});

test('no Vermont place is tied to an Adirondack forecast', () => {
  const vermont = places.states.find((s) => s.code === 'vt')!.sections.flatMap((s) => s.places.map((p) => p.id));
  const bound = bindings.places as Record<string, { rec?: unknown }>;
  // The combined "Northern Adirondacks ... and the Northern Green Mountains" title is a fair match.
  for (const id of vermont) assert.doesNotMatch(JSON.stringify(bound[id]?.rec), /"sectionMatch":"[^"]*Adirondacks/, id);
});

test('chart dates reuse their formatters', () => {
  const Original = Intl.DateTimeFormat;
  let made = 0;
  Intl.DateTimeFormat = new Proxy(Original, { construct: (target, args) => ((made += 1), Reflect.construct(target, args)) });
  try {
    for (let hour = 0; hour < 168; hour++) {
      const ms = at('2026-12-27T00:00:00-05:00') + hour * 3_600_000;
      forecastDayKey(ms);
      dayPartEt(ms);
    }
  } finally {
    Intl.DateTimeFormat = Original;
  }
  assert.equal(made, 0);
});
