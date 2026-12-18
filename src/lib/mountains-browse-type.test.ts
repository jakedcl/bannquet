import assert from 'node:assert/strict';
import test from 'node:test';
import { buildMountainBrowseRows } from '@/lib/mountains-browse';
import { matchesMountainBrowseType, mountainBrowseType } from '@/lib/mountains-browse-type';

test('mountain browse types partition forecast rows', async () => {
  const rows = await buildMountainBrowseRows();
  let summits = 0;
  let valleys = 0;
  let notches = 0;
  for (const row of rows) {
    const type = mountainBrowseType(row);
    if (type === 'summits') summits += 1;
    if (type === 'valleys') valleys += 1;
    if (type === 'notches') notches += 1;
  }
  assert.equal(summits + valleys + notches, rows.length);
  assert.equal(notches, 4);
  assert.equal(valleys, 14);
  assert.equal(matchesMountainBrowseType(rows.find((r) => r.name === 'Pinkham Notch')!, 'notches'), true);
  assert.equal(matchesMountainBrowseType(rows.find((r) => r.isBase)!, 'valleys'), true);
});