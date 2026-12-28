import assert from 'node:assert/strict';
import test from 'node:test';
import { reportAmount, reportPlace, writtenBeforeToday } from '@/lib/mountain-weather/snow-card';

test('spotter place shorthand reads as words', () => {
  assert.equal(reportPlace('2 NE Keene Valley'), '2 mi NE of Keene Valley');
  assert.equal(reportPlace('1.5 WSW Stowe'), '1.5 mi WSW of Stowe');
  assert.equal(reportPlace('North Elba'), 'North Elba');
  assert.equal(reportPlace(null), 'Place not given');
});

test('report amounts use one short unit', () => {
  assert.equal(reportAmount(4.2, 'INCH'), '4.2 in');
  assert.equal(reportAmount(3, null), '3');
  assert.equal(reportAmount(null, 'Inch'), 'No amount');
});

test('only text from an earlier Eastern day gets a date', () => {
  const now = Date.parse('2026-12-28T03:00:00Z'); // Dec 27, 10 PM ET
  assert.equal(writtenBeforeToday('2026-12-25T12:06:00Z', now), 'Dec 25');
  assert.equal(writtenBeforeToday('2026-12-27T12:06:00Z', now), null);
  assert.equal(writtenBeforeToday(null, now), null);
});
