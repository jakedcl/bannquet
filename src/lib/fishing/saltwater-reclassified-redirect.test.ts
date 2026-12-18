import assert from 'node:assert/strict';
import test from 'node:test';
import { freshwaterHrefForReclassifiedGisSpot } from '@/lib/fishing/saltwater-reclassified-redirect';

test('reclassified GIS spots redirect into freshwater search', () => {
  assert.equal(
    freshwaterHrefForReclassifiedGisSpot('mef-boat_launch-42', 'Alford Lake Boat Launch'),
    '/fishing/freshwater?state=me&q=Alford+Lake+Boat+Launch',
  );
  assert.equal(
    freshwaterHrefForReclassifiedGisSpot('njf-fishing_access-99', 'Alcyon Lake'),
    '/fishing/freshwater?state=nj&q=Alcyon+Lake',
  );
  assert.equal(freshwaterHrefForReclassifiedGisSpot('shore-great-kills', 'Great Kills'), null);
});