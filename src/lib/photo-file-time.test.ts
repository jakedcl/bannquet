import assert from 'node:assert/strict';
import test from 'node:test';
import { takenAtFromFileName } from './photo-file-time';

test('DJI Fly exports get their time from the file name (Eastern daylight)', () => {
  // Same photo tomvanz.com has as 2026-10-11T15:09:52Z.
  assert.equal(
    takenAtFromFileName('dji_fly_20261011_110952_91_1791731416104_photo_optimized.jpg'),
    '2026-10-11T15:09:52.000Z',
  );
});

test('drone camera-roll names work too, in Eastern standard time', () => {
  assert.equal(takenAtFromFileName('DJI_20260115083000_0001_D.JPG'), '2026-01-15T13:30:00.000Z');
});

test('daylight time switches on the right Sundays', () => {
  assert.equal(takenAtFromFileName('dji_fly_20260308_120000_1.jpg'), '2026-03-08T16:00:00.000Z');
  assert.equal(takenAtFromFileName('dji_fly_20260307_120000_1.jpg'), '2026-03-07T17:00:00.000Z');
  assert.equal(takenAtFromFileName('dji_fly_20261031_120000_1.jpg'), '2026-10-31T16:00:00.000Z');
  assert.equal(takenAtFromFileName('dji_fly_20261101_120000_1.jpg'), '2026-11-01T17:00:00.000Z');
});

test('other names and impossible stamps give no time', () => {
  assert.equal(takenAtFromFileName('IMG_1234.jpeg'), null);
  assert.equal(takenAtFromFileName('DJI_0692.JPG'), null);
  assert.equal(takenAtFromFileName('dji_fly_20261399_250000_1.jpg'), null);
  assert.equal(takenAtFromFileName('dji_fly_20991011_110952_1.jpg'), null);
  assert.equal(takenAtFromFileName(null), null);
});
