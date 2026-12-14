import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { backcountrySourceQueryError } from './source-route-query';

describe('backcountrySourceQueryError', () => {
  test('community loads without bbox or zoom', () => {
    const url = new URL('https://www.bannquet.com/api/backcountry/community');
    assert.equal(backcountrySourceQueryError('community', url), null);
  });

  test('gis sources still require bbox and zoom', () => {
    const url = new URL('https://www.bannquet.com/api/backcountry/nh');
    assert.equal(backcountrySourceQueryError('nh', url), 'bbox and zoom are required');
    url.searchParams.set('bbox', '-72,43,-71,45');
    url.searchParams.set('zoom', '10');
    assert.equal(backcountrySourceQueryError('nh', url), null);
  });
});