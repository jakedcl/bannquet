import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { avalancheProductQueryUrl } from '@/lib/mountain-weather/avalanche-display';
import { parseAvalancheProduct } from '@/lib/mountain-weather/parse/avalanche';

const FIX = path.resolve(process.cwd(), 'src/lib/mountain-weather/fixtures');

test('avalanche product query URL uses center and zone ids', () => {
  assert.equal(
    avalancheProductQueryUrl('MWAC', 2355),
    'https://api.avalanche.org/v2/public/product?type=forecast&center_id=MWAC&zone_id=2355',
  );
  assert.equal(
    avalancheProductQueryUrl('NYSAC', 3017),
    'https://api.avalanche.org/v2/public/product?type=forecast&center_id=NYSAC&zone_id=3017',
  );
});

test('summary product with danger_level -1 prose is not off-season', () => {
  const mapLayer = {
    productId: 2355,
    zoneName: 'Presidential Range',
    centerId: 'MWAC' as const,
    centerName: 'MWAC',
    offSeason: true,
    travelAdvice: null,
    dangerLabel: 'no rating',
    dangerLevel: -1,
    link: 'https://example.com',
    startDate: '2026-12-17T13:12:00',
    endDate: '2026-12-25T10:00:00',
    state: 'NH',
  };
  const text = readFileSync(path.join(FIX, 'avalanche-summary-sample.json'), 'utf8');
  const bundle = parseAvalancheProduct(text, mapLayer);
  assert.equal(bundle.productType, 'summary');
  assert.equal(bundle.offSeason, false);
  assert.ok(bundle.bottomLine);
  assert.ok(bundle.hazardDiscussion);
  assert.equal(bundle.publishedTime, '2026-12-17T13:12:00+00:00');
  assert.equal(bundle.expiresTime, '2026-12-25T10:00:00+00:00');
  assert.equal(bundle.bulletinId, 187453);
});