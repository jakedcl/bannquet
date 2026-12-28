import assert from 'node:assert/strict';
import test from 'node:test';
import { dropUnconfirmedMaineStockingPins } from '@/lib/fishing/freshwater-catalog-wire';
import type { FreshwaterRow } from '@/lib/fishing/freshwater-rows';

const row = (id: string, county: string | null, lat: number, lon: number) => ({ id, county, lat, lon, stateCode: 'me' }) as FreshwaterRow;

test('a stored Maine stocking pin stays only where its water names the same county', () => {
  const [wrong, right] = dropUnconfirmedMaineStockingPins([
    row('me-stock-10/2/2026-WILSON P (LITTLE)-91', 'Androscoggin', 45.376092, -69.489559),
    row('me-stock-10/2/2026-KENDUSKEAG STREAM-3', 'Penobscot', 44.9297, -68.9453),
    row('mef-wild_trout-9', null, 45.376092, -69.489559),
    row('river-1', 'Penobscot County', 44.9297, -68.9453),
  ]);
  assert.equal(wrong.lat, null);
  assert.equal(right.lat, 44.9297);
});
