import { snowInchesText } from '@/lib/mountain-weather/snow-amount-text';
import assert from 'node:assert/strict';
import test from 'node:test';
import type { MeasuredStation } from '@/lib/mountain-weather/measured-conditions';
import type { UnifiedPlaceStation } from '@/lib/mountain-weather/place-unified-stations';
import type { SnowGroundReading } from '@/lib/mountain-weather/snow-types';
import { stationCardView, stationDisplayName, stationWhere } from '@/lib/mountain-weather/station-card';

const snow = (fields: SnowGroundReading['fields']): SnowGroundReading => ({
  stationId: 'S', name: 'S', operator: 'NOHRSC', relay: null, kind: 'measured', distanceMi: 26.7, elevationFt: 200, elevationDiffFt: -830,
  observedAt: '2026-12-27T12:00:00Z', observedAtEt: null, ageMinutes: 840, stale: false, fields, href: null, sourceHref: null, dedupeKey: 'S',
});
const reading = (o: Partial<MeasuredStation>) =>
  ({ stationId: 'S', name: 'S', temperature: null, windSpeed: null, windGust: null, windChill: null, snowDepthIn: null, observedAt: '2026-12-28T01:00:00Z', ageMinutes: 10, stale: false, ...o }) as MeasuredStation;
const row = (o: Partial<UnifiedPlaceStation>): UnifiedPlaceStation => ({ stationId: 'S', link: null, snow: null, reading: undefined, isObserver: false, ...o });

test('station names in capitals read as names', () => {
  assert.equal(stationDisplayName('MORIAH 1.9 ESE, NY'), 'Moriah (1.9 mi ESE)');
  assert.equal(stationDisplayName('VERGENNES'), 'Vergennes');
  assert.equal(stationDisplayName('SOUTH LINCOLN'), 'South Lincoln');
  assert.equal(stationDisplayName('Lake Placid'), 'Lake Placid');
  assert.equal(stationDisplayName('MMNV1'), 'MMNV1');
});

test('a snow-only station shows its depth, distance and height gap', () => {
  const s = snow([{ label: 'Snow depth', value: '0 in', element: 'snowdepth' }]);
  const view = stationCardView(row({ snow: s }));
  assert.equal(view?.value, '0 in');
  assert.equal(view?.label, 'Snow depth');
  assert.equal(stationWhere({ link: null, snow: s }), '26.7 mi · -830 ft');
});

test('a trace depth is not shown as thousandths, and one precipitation report shows once', () => {
  assert.equal(stationCardView(row({ snow: snow([{ label: 'Snow depth', value: snowInchesText(0.001), element: 'snowdepth' }]) }))?.value, 'Trace');
  const view = stationCardView(
    row({
      isObserver: true,
      reading: reading({ temperature: 25, snowDepthIn: 2, columns: { precipDay: 0 } }),
      snow: snow([{ label: 'Precipitation', value: '0.00 in', element: 'precip' }]),
    }),
  );
  assert.deepEqual(view?.metrics.map((m) => m.label), ['Precip']);
  assert.equal(view?.snowDepth, '2 in');
});

test('a weather station leads with temperature, wind beside it, and snow depth as its second big number', () => {
  const view = stationCardView(row({ reading: reading({ temperature: 26, windSpeed: 4, windGust: 5, snowDepthIn: 1 }) }));
  assert.equal(view?.value, '26°F');
  assert.equal(view?.wind, '4 mph, gust 5');
  assert.equal(view?.snowDepth, '1 in');
  assert.deepEqual(view?.metrics, []);
});

test('wind alone is labeled, and a depth from another source keeps its own time', () => {
  const view = stationCardView(
    row({ reading: reading({ windSpeed: 12, snowDepthIn: 3, snowDepthFallback: { observedAt: '2026-12-27T12:00:00Z', href: 'x', stale: false } }) }),
  );
  assert.equal(view?.value, '12 mph');
  assert.equal(view?.label, 'Wind');
  assert.deepEqual(view?.metrics, []);
  assert.deepEqual(view?.otherDepth, { value: '3 in', observedAt: '2026-12-27T12:00:00Z' });
});

test('a station with nothing to show gets no card', () => {
  assert.equal(stationCardView(row({})), null);
  assert.equal(stationCardView(row({ snow: snow([]) })), null);
  assert.equal(stationCardView(row({ reading: reading({}), isObserver: true })), null);
});
