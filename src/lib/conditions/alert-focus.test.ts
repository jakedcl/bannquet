import assert from 'node:assert/strict';
import test from 'node:test';
import { alertFocusHref, alertKey, alertRowId, parseAlertFocus } from './alert-focus';

const POINT_ID = 'https://api.weather.gov/alerts/urn:oid:2.49.0.1.840.0.abc.001.1';
const REGION_ID = 'urn:oid:2.49.0.1.840.0.abc.001.1';

test('point feed and regional feed ids meet on the same row', () => {
  assert.equal(alertKey(POINT_ID), alertKey(REGION_ID));
  assert.equal(alertRowId(POINT_ID), alertRowId(REGION_ID));
});

test('a focus link round-trips every alert', () => {
  const href = alertFocusHref([POINT_ID, 'urn:oid:2.49.0.1.840.0.def.002.1']);
  const params = new URL(href, 'https://example.com').searchParams;
  assert.equal(params.get('tab'), 'alerts');
  assert.deepEqual([...parseAlertFocus(params.get('alert') ?? undefined)], [
    '2.49.0.1.840.0.abc.001.1',
    '2.49.0.1.840.0.def.002.1',
  ]);
});

test('no alert param means nothing is focused', () => {
  assert.equal(parseAlertFocus(undefined).size, 0);
  assert.equal(parseAlertFocus('').size, 0);
});
