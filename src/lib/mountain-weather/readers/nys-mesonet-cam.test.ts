import assert from 'node:assert/strict';
import test from 'node:test';
import { latestNysmPhoto, nysmCamListUrl, parseNysmCamSourceId } from '@/lib/mountain-weather/readers/nys-mesonet-cam';

test('nysmCamListUrl uses a two-hour UTC window ending at latest', () => {
  const url = nysmCamListUrl('WFMB', 'nysm', new Date('2026-12-01T16:00:00.000Z'));
  assert.match(url, /\/list\/nysm\/WFMB\/2026-12-01T14:00:00\.000Z\/latest$/);
});

test('latestNysmPhoto picks the last row in list order', () => {
  const row = latestNysmPhoto([
    { timestamp: 1, url: 'https://example.test/a.jpg' },
    { timestamp: 2, url: 'https://example.test/b.jpg' },
  ]);
  assert.equal(row?.url, 'https://example.test/b.jpg');
});

test('parseNysmCamSourceId reads the station id suffix', () => {
  assert.equal(parseNysmCamSourceId('nysm-cam:WFMB'), 'WFMB');
  assert.equal(parseNysmCamSourceId('nysm-cam:alpine:WFPORC'), 'WFPORC');
  assert.equal(parseNysmCamSourceId('uasrc-whiteface-timelapse'), null);
});

test('alpine cameras use the alpine list path', () => {
  assert.match(nysmCamListUrl('WFPORC', 'alpine'), /\/list\/alpine\/WFPORC\//);
});