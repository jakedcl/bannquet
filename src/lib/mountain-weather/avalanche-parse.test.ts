import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { avalancheCenterHeadline, avalancheMaxDangerLevel } from '@/lib/mountain-weather/avalanche-display';
import {
  parseAvalancheMapLayer,
  parseAvalancheProduct,
} from '@/lib/mountain-weather/parse/avalanche';

const FIX = path.resolve(process.cwd(), 'src/lib/mountain-weather/fixtures');

test('MWAC map-layer off-season feature parses without implying low danger', () => {
  const layerText = JSON.stringify({
    features: [
      {
        id: 2355,
        properties: {
          name: 'Mount Washington',
          center: 'MWAC',
          off_season: true,
          danger: 'no rating',
          danger_level: -1,
          start_date: '2026-04-08T06:00:00-04:00',
          end_date: '2026-04-09T06:00:00-04:00',
        },
      },
    ],
  });
  const features = parseAvalancheMapLayer(layerText, 'MWAC');
  assert.equal(features.length, 1);
  assert.equal(features[0].offSeason, true);
  assert.equal(features[0].dangerLevel, -1);
  const bundle = parseAvalancheProduct('{}', features[0]);
  assert.equal(bundle.offSeason, true);
  assert.equal(bundle.dangerBands.length, 0);
  assert.equal(bundle.lastKnownIssued, '2026-04-09T06:00:00-04:00');
});

test('summary bulletin strips HTML from bottom line and discussion', () => {
  const mapLayer = {
    productId: 3017,
    zoneName: 'Adirondack High Peaks Complex',
    centerId: 'NYSAC' as const,
    centerName: 'DECAF',
    offSeason: false,
    travelAdvice: null,
    dangerLabel: null,
    dangerLevel: -1,
    link: 'https://example.com',
    startDate: null,
    endDate: null,
    state: 'NY',
  };
  const text = readFileSync(path.join(FIX, 'avalanche-summary-sample.json'), 'utf8');
  const bundle = parseAvalancheProduct(text, mapLayer);
  assert.equal(bundle.bottomLine, 'Despite significant snowfall, well-developed snowfields remain limited.');
  assert.equal(bundle.hazardDiscussion, 'Recent rain transitioned to snow Wednesday evening.');
  assert.ok(!bundle.bottomLine?.includes('<'));
});

test('MWAC in-season product fixture parses bands and problems', () => {
  const mapLayer = {
    productId: 2355,
    zoneName: 'Presidential Range',
    centerId: 'MWAC' as const,
    centerName: 'MWAC',
    offSeason: false,
    travelAdvice: null,
    dangerLabel: 'moderate',
    dangerLevel: 2,
    link: 'https://example.com',
    startDate: null,
    endDate: null,
    state: 'NH',
  };
  const text = readFileSync(path.join(FIX, 'avalanche-mwac-sample.json'), 'utf8');
  const bundle = parseAvalancheProduct(text, mapLayer);
  assert.equal(bundle.offSeason, false);
  // upper / middle / lower are danger ratings, not feet. Tomorrow's 4 is not today's danger.
  assert.deepEqual(bundle.dangerBands.map((b) => [b.validDay, b.name, b.dangerLevel]), [
    ['current', 'Upper elevations', 3],
    ['current', 'Middle elevations', 2],
    ['current', 'Lower elevations', 2],
    ['tomorrow', 'Upper elevations', 4],
    ['tomorrow', 'Middle elevations', 2],
    ['tomorrow', 'Lower elevations', 1],
  ]);
  assert.equal(bundle.dangerLevel, 3);
  assert.equal(bundle.dangerLabel, 'Considerable');
  assert.equal(avalancheMaxDangerLevel(bundle), 3);
  assert.equal(avalancheCenterHeadline('ok', bundle), 'Considerable danger (3 of 5)');
  assert.equal(bundle.problems[0].size, '1 to 2');
  assert.deepEqual(bundle.problems[0].aspects, ['north', 'northeast']);
  assert.deepEqual(bundle.problems[0].elevations, ['upper', 'middle']);
  assert.ok(bundle.bottomLine);
  assert.ok(bundle.weatherData);
});

test('avalanche bindings JSON lists polygon-bound places plus pinkham exception', async () => {
  const bindings = (await import('../../../config/mountain-weather/avalanche-bindings.json')).default as {
    places: Record<string, unknown>;
  };
  assert.equal(Object.keys(bindings.places).length, 18);
});