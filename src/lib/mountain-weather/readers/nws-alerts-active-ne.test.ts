import assert from 'node:assert/strict';
import test from 'node:test';
import { mergeNortheastAlertFeeds } from './nws-alerts-active-ne';

function feature(id: string, event: string, ugc: string): object {
  return {
    type: 'Feature',
    properties: {
      id,
      event,
      geocode: { UGC: [ugc] },
    },
  };
}

function collection(...features: object[]) {
  return JSON.stringify({ type: 'FeatureCollection', features });
}

test('mergeNortheastAlertFeeds dedupes the same NWS alert id across state feeds', () => {
  const ny = collection(feature('urn:oid:abc', 'Wind Advisory', 'NYZ001'));
  const vt = collection(feature('urn:oid:abc', 'Wind Advisory', 'VTZ001'));
  const merged = mergeNortheastAlertFeeds([
    { text: ny, issuedAt: null },
    { text: vt, issuedAt: null },
  ]);
  assert.equal(merged.alerts.length, 1);
  assert.equal(merged.raw.length, 1);
});

test('mergeNortheastAlertFeeds keeps distinct alert ids', () => {
  const ny = collection(
    feature('urn:oid:1', 'Wind Advisory', 'NYZ001'),
    feature('urn:oid:2', 'Frost Advisory', 'NYZ002'),
  );
  const merged = mergeNortheastAlertFeeds([{ text: ny, issuedAt: null }]);
  assert.equal(merged.alerts.length, 2);
});

test('mergeNortheastAlertFeeds ignores alerts outside NY VT NH ME marine zones', () => {
  const outside = collection(feature('urn:oid:x', 'Tornado Warning', 'TXZ123'));
  const merged = mergeNortheastAlertFeeds([{ text: outside, issuedAt: null }]);
  assert.equal(merged.alerts.length, 0);
});