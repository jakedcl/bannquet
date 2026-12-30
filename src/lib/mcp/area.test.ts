import assert from 'node:assert/strict';
import test from 'node:test';
import { askStepSettings } from '@/lib/ask/handle';
import { ASK_MAX_STEPS, ASK_MAX_TOOL_CALLS } from '@/lib/ask/config';
import { resolveArea, stationWhere, windNumber, type AreaSection } from '@/lib/mcp/area';
import { envelope, okResult, STRUCTURED_CONTENT_MAX_BYTES, structuredBytes } from '@/lib/mcp/result';
import { areaOverviewSchema } from '@/lib/mcp/schemas';
import { MCP_TOOL_NAMES } from '@/lib/mcp/server';
import { dailyModelTotals } from '@/lib/mcp/tools/mountain-conditions';

const place = (id: string, lat: number, lng: number, elevationFt = 4000) => ({ id, name: id, lat, lng, elevationFt, isBase: false });

const SECTIONS: AreaSection[] = [
  { state: 'ny', stateName: 'New York', id: 'adirondack-high-peaks', title: 'Adirondack High Peaks', places: [place('mount-marcy', 44.11, -73.92), place('whiteface-mountain', 44.37, -73.9)] },
  { state: 'ny', stateName: 'New York', id: 'northern-adirondacks', title: 'Northern Adirondacks', places: [place('lyon-mountain', 44.72, -73.87)] },
  { state: 'ny', stateName: 'New York', id: 'catskill-mountains', title: 'Catskill Mountains', places: [place('slide-mountain', 42.0, -74.38)] },
  { state: 'nh', stateName: 'New Hampshire', id: 'presidential-range', title: 'Presidential Range', places: [place('mount-washington', 44.27, -71.3, 6288)] },
  { state: 'nh', stateName: 'New Hampshire', id: 'franconia-pemi', title: 'Franconia & Pemi', places: [place('mount-lafayette', 44.16, -71.64)] },
  { state: 'nh', stateName: 'New Hampshire', id: 'monadnock-region', title: 'Monadnock Region', places: [place('mount-monadnock', 42.86, -72.1)] },
];

test('range names cover every section in the range, with the matching river region', () => {
  const adk = resolveArea({ area: 'adirondacks' }, SECTIONS)!;
  assert.deepEqual(adk.sections.map((s) => s.id), ['adirondack-high-peaks', 'northern-adirondacks']);
  assert.deepEqual(adk.gaugeRegions, ['Adirondacks']);
  assert.ok(adk.center && adk.radiusMi && adk.radiusMi > 10);

  const whites = resolveArea({ area: 'White Mountains' }, SECTIONS)!;
  assert.deepEqual(whites.sections.map((s) => s.id), ['presidential-range', 'franconia-pemi']);
  assert.deepEqual(whites.gaugeRegions, ['Whites']);
});

test('a section title, a state, a named point, and lat/lng all resolve', () => {
  assert.deepEqual(resolveArea({ area: 'presidential' }, SECTIONS)!.sections.map((s) => s.id), ['presidential-range']);
  const nh = resolveArea({ area: 'New Hampshire' }, SECTIONS)!;
  assert.equal(nh.sections.length, 3);
  assert.deepEqual(nh.states, ['nh']);
  const town = resolveArea({ area: 'Lake Placid', radiusMi: 15 }, SECTIONS, [{ name: 'Lake Placid', lat: 44.28, lng: -73.98 }])!;
  assert.equal(town.radiusMi, 15);
  assert.equal(town.sections.length, 0);
  assert.match(town.label, /Lake Placid/);
  const point = resolveArea({ lat: 44.2, lng: -71.3 }, SECTIONS)!;
  assert.equal(point.radiusMi, 20);
  assert.equal(resolveArea({ area: 'atlantis' }, SECTIONS), null);
});

test('station location is said plainly: on the summit, or how far and how much lower', () => {
  assert.equal(stationWhere({ atPlace: true, distanceMi: 0.1, stationLowerByFt: 20 }), 'on the summit');
  assert.equal(stationWhere({ atPlace: false, distanceMi: 9.4, stationLowerByFt: 3326 }), '9.4 mi from the summit, 3,326 ft lower');
  assert.equal(
    stationWhere({ atPlace: false, distanceMi: 1.2, stationLowerByFt: 900 }, 'Mountainside'),
    'on the mountainside, 1.2 mi from the summit, 900 ft lower',
  );
  assert.equal(stationWhere({ atPlace: false, distanceMi: 4, stationLowerByFt: null }), '4 mi from the summit');
});

test('NWS wind text ranks by its biggest number', () => {
  assert.equal(windNumber('N 35 to 38 mph'), 38);
  assert.equal(windNumber('W 10 mph'), 10);
  assert.equal(windNumber(null), null);
});

test('area tool schema needs an area or a point, and is on the MCP list', () => {
  assert.equal(areaOverviewSchema.safeParse({ area: 'Adirondacks', kind: 'mountains', sortBy: 'wind' }).success, true);
  assert.equal(areaOverviewSchema.safeParse({ lat: 44.2, lng: -73.9, radiusMi: 15, kind: 'rivers' }).success, true);
  assert.equal(areaOverviewSchema.safeParse({ kind: 'rivers' }).success, false);
  assert.equal(areaOverviewSchema.safeParse({ area: 'x', limit: 50 }).success, false);
  assert.ok(MCP_TOOL_NAMES.includes('get_area_overview'));
});

test('Ask must write its answer once the tool or step budget is spent', () => {
  assert.equal(askStepSettings(0, 0), undefined);
  assert.deepEqual(askStepSettings(1, ASK_MAX_TOOL_CALLS), { toolChoice: 'none', activeTools: [] });
  assert.deepEqual(askStepSettings(ASK_MAX_STEPS - 1, 1), { toolChoice: 'none', activeTools: [] });
});

test('model amounts collapse to one row per Eastern day', () => {
  const start = Date.parse('2027-01-01T17:00:00Z');
  const six = 6 * 3600_000;
  const rows = dailyModelTotals(
    [[start, 6, 0.2], [start + six, 6, 0.3], [start + 2 * six, 6, 1]],
    [[start, 6, 0.01], [start + six, 6, 0.02], [start + 2 * six, 6, 0.1]],
  );
  assert.equal(rows.length, 2);
  assert.deepEqual(rows[0], { day: 'Fri, Jan 1', snowIn: 0.5, waterIn: 0.03 });
});

test('the size cap trims the bulkiest list, not the forecast that happens to come first', () => {
  const periods = Array.from({ length: 14 }, (_, i) => ({ name: `Day ${i}`, temperatureF: 20, wind: 'W 10 mph' }));
  const bulky = Array.from({ length: 160 }, (_, i) => ({ amount: 0, periodStart: `2027-01-0${i}T00:00:00.000Z` }));
  const result = okResult('x', envelope({ path: '/places/x', sources: [], data: { forecast: { periods }, modelAmounts: { snowIn: bulky } } }));
  const data = result.structuredContent.data as { forecast: { periods: unknown[] }; modelAmounts: { snowIn: unknown[] } };
  assert.equal(data.forecast.periods.length, 14);
  assert.ok(data.modelAmounts.snowIn.length < 160);
  assert.ok(structuredBytes(result.structuredContent) <= STRUCTURED_CONTENT_MAX_BYTES);
});
