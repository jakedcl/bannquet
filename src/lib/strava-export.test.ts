import assert from 'node:assert/strict';
import test from 'node:test';
import {
  hideEndsFor,
  isNortheast,
  mapStravaType,
  parseCsv,
  parseStravaDate,
  readActivitiesCsv,
} from './strava-export';

test('CSV keeps commas, quotes and newlines inside quoted fields', () => {
  const rows = parseCsv('a,b,c\r\n1,"two, ""2""","three\nlines"\n');
  assert.deepEqual(rows, [
    ['a', 'b', 'c'],
    ['1', 'two, "2"', 'three\nlines'],
  ]);
});

test('Strava dates are read as UTC', () => {
  assert.equal(parseStravaDate('Nov 28, 2026, 8:43:14 PM'), '2026-11-28T20:43:14.000Z');
  assert.equal(parseStravaDate('Aug 12, 2023, 12:05:00 AM'), '2023-08-12T00:05:00.000Z');
  assert.equal(parseStravaDate('Aug 12, 2023, 12:05:00 PM'), '2023-08-12T12:05:00.000Z');
  assert.equal(parseStravaDate('yesterday'), null);
});

test('Strava types map to Bannquet activities, climbs read as hikes, and the rest are skipped', () => {
  assert.equal(mapStravaType('Run'), 'run');
  assert.equal(mapStravaType('E-Bike Ride'), 'bike');
  assert.equal(mapStravaType('Backcountry Ski'), 'ski');
  assert.equal(mapStravaType('Snowboard'), 'snowboard');
  assert.equal(mapStravaType('Rock Climb'), 'hike');
  assert.equal(mapStravaType('Swim'), null);
});

test('ends are hidden on activities that usually start at home', () => {
  assert.equal(hideEndsFor('run'), true);
  assert.equal(hideEndsFor('bike'), true);
  assert.equal(hideEndsFor('walk'), true);
  assert.equal(hideEndsFor('hike'), false);
  assert.equal(hideEndsFor('ski'), false);
});

test('the Northeast box covers Staten Island and Katahdin but not Colorado', () => {
  assert.equal(isNortheast(40.62, -74.12), true);
  assert.equal(isNortheast(45.9, -68.92), true);
  assert.equal(isNortheast(39.6, -106.0), false);
});

test('activities.csv reads meters and seconds from the later duplicate columns', () => {
  const csv = [
    'Activity ID,Activity Date,Activity Name,Activity Type,Activity Description,Elapsed Time,Distance,Filename,Elapsed Time,Moving Time,Distance,Elevation Gain',
    '123,"Nov 28, 2026, 8:43:14 PM",Afternoon Run,Run,"Easy, slow",1394,3.83,activities/123.gpx,1394.0,1371.0,3836.8,64.9',
  ].join('\n');
  const [row] = readActivitiesCsv(csv);
  assert.deepEqual(row, {
    id: '123',
    date: '2026-11-28T20:43:14.000Z',
    name: 'Afternoon Run',
    type: 'Run',
    description: 'Easy, slow',
    filename: 'activities/123.gpx',
    movingS: 1371,
    distanceM: 3837,
    elevGainM: 65,
  });
});
