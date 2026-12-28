import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import bindingsJson from '../../../config/mountain-weather/source-bindings.json';
import type { PlaceSourceBinding } from '@/lib/mountain-weather/source-bindings';

const bindings = bindingsJson as { places: Record<string, PlaceSourceBinding> };
import { mergeAvgDateGrids } from '@/lib/mountain-weather/avg-matrix';
import { parseAvgBulletin, pickAvgPoint } from '@/lib/mountain-weather/parse/avg';
import { parseAvgToken } from '@/lib/mountain-weather/parse/avg-values';
import { defaultResumeHint } from '@/lib/mountain-weather/parse/seasonal-off';

const FIX = path.resolve(process.cwd(), 'src/lib/mountain-weather/fixtures');

test('AVG token parser keeps nulls for MM and empty gusts', () => {
  assert.equal(parseAvgToken(''), null);
  assert.equal(parseAvgToken('MM'), null);
  assert.equal(parseAvgToken('T'), 'T');
  assert.equal(parseAvgToken('0'), 0);
});

test('BTV winter fixture parses seven distinct point titles', () => {
  const text = readFileSync(path.join(FIX, 'avg-btv-winter-sample.txt'), 'utf8');
  const bulletin = parseAvgBulletin(text, '2026-11-13T21:07:00+00:00', 'test-btv');
  assert.equal(bulletin.points.length, 7);
  const smug = pickAvgPoint(bulletin, 'Smugglers Notch');
  assert.ok(smug);
  assert.equal(smug.elevationFt, 3370);
  assert.ok(smug.grids.length >= 2, 'expected 3-hourly and 6-hourly date grids');
  const hourly = smug.grids[0];
  assert.match(hourly.dateHeading ?? '', /Saturday/i);
  assert.ok(hourly.timeLabels.length >= 10);
  const gust = hourly.rows.find((r) => r.key.includes('wind_gust'));
  assert.ok(gust);
  assert.equal(gust.values.length, 0);
  const ratio = hourly.rows.find((r) => r.key.includes('snow_ratio'));
  assert.ok(ratio);
  assert.ok(ratio.values.some((v) => typeof v === 'number'));
  const sixHour = smug.grids[1];
  assert.match(sixHour.dateHeading ?? '', /Mon 11\/16/i);
  assert.ok(sixHour.rows.some((r) => r.label.includes('12 Hour QPF')));
  assert.ok(sixHour.timeLabels.length >= 10);
});

test('GYX winter fixture includes Washington and Franconia points', () => {
  const text = readFileSync(path.join(FIX, 'avg-gyx-winter-sample.txt'), 'utf8');
  const bulletin = parseAvgBulletin(text, '2026-11-13T20:30:00+00:00', 'test-gyx');
  assert.ok(bulletin.points.length >= 9);
  const wash = pickAvgPoint(bulletin, 'PRESIDENTIAL RANGE FORECAST AREA/MOUNT WASHINGTON');
  assert.ok(wash);
  const fran = pickAvgPoint(bulletin, 'FRANCONIA NOTCH/MOUNT LAFAYETTE');
  assert.ok(fran);
  assert.equal(fran.elevationFt, 4000);
  const snowLevel = wash.grids[0]?.rows.find((r) => r.key.includes('snow_level'));
  assert.ok(snowLevel, 'GYX Washington block should include snow level row when present');
  assert.ok(wash.grids.length >= 1);
  assert.equal(wash.grids[0].rows.some((row) => /^\d{1,2}[AP]$/.test(row.label)), false);
});

test('IEM AFOS archive fixture parses Smugglers block', () => {
  const text = readFileSync(path.join(FIX, 'avg-btv-iem-2026-02-10.txt'), 'utf8');
  const bulletin = parseAvgBulletin(text, '2026-02-10T12:00:00+00:00', 'iem');
  assert.ok(bulletin.points.length >= 1);
  assert.ok(pickAvgPoint(bulletin, 'Smugglers Notch'));
});

test('IEM-style off-season bulletin is seasonal-off without points', () => {
  const text = readFileSync(path.join(FIX, 'avg-btv-off-season.txt'), 'utf8');
  const bulletin = parseAvgBulletin(text, '2026-06-01T08:00:00+00:00', 'off');
  assert.equal(bulletin.points.length, 0);
  assert.equal(bulletin.seasonalOff, true);
  assert.match(defaultResumeHint('AVG'), /late fall/i);
});

test('AVG bindings: no VT Monadnock vs NH Monadnock title collision', () => {
  const places = bindings.places;
  const vtMonadnock = places['monadnock-mountain']?.avg;
  const nhMonadnock = places['mount-monadnock']?.avg;
  assert.equal(vtMonadnock, undefined);
  assert.equal(nhMonadnock, undefined);
  const mansfield = places['mount-mansfield']?.avg;
  assert.ok(mansfield && !Array.isArray(mansfield));
  assert.match(mansfield.pointMatch, /Smugglers/i);
  const adams = places['mount-adams']?.avg;
  assert.ok(Array.isArray(adams));
  assert.equal(adams.length, 2);
  assert.match(adams[0].pointMatch, /WASHINGTON/i);
  assert.match(adams[1].pointMatch, /RAVINES/i);
});

test('Washington and Adams pages bind both elevation REC and allLocations bands', () => {
  const wash = bindings.places['mount-washington'];
  const adams = bindings.places['mount-adams'];
  assert.ok(wash?.rec && Array.isArray(wash.rec) && wash.rec.length === 2);
  assert.ok(adams?.rec && Array.isArray(adams.rec) && adams.rec.length === 2);
  assert.ok(wash.rec.some((r) => /4000/.test(r.sectionMatch)));
  assert.ok(wash.rec.some((r) => /2500/.test(r.sectionMatch)));
  assert.ok(wash.allLocations && Array.isArray(wash.allLocations) && wash.allLocations.length === 2);
  assert.ok(adams.allLocations && Array.isArray(adams.allLocations) && adams.allLocations.length === 2);
  assert.ok(wash.allLocations.some((a) => a.loc === 'MOUNT ADAMS' && a.bandLabel?.includes('Mid-elevation')));
  assert.ok(adams.allLocations.some((a) => a.loc === 'MOUNT WASHINGTON'));
});

test('sparse rows stay under the hours they were printed under', () => {
  const text = `
...PRESIDENTIAL RANGE FORECAST AREA/MOUNT WASHINGTON (6,288 FT)...

DATE                                   MONDAY 12/28/26                         TUESDAY 12/29/26
TIME (LT)          19   22   01   04   07   10   13   16   19   22   01   04   07   10   13   16   19
                   7P   10P  1A   4A   7A   10A  1P   4P   7P   10P  1A   4A   7A   10A  1P   4P   7P   

CLOUD COVER        OV   OV   OV   OV   OV   OV   OV   OV   OV   OV   OV   OV   OV   OV   OV   OV   OV
CLOUD COVER (%)    95   95   95   95   90   95   95  100   95  100  100  100  100  100   90   90   80
MIN/MAX TEMP                           21                  28                  25                  29
WIND GUST (MPH)                                  66   90  124  124  113   96   79                    
6 HOUR SNOW                 0.0       0.0       0.8       6.5       6.4       1.5       0.7       0.3
`;
  const point = pickAvgPoint(parseAvgBulletin(text, null, null), 'MOUNT WASHINGTON');
  assert.ok(point);
  const { columns, rows } = mergeAvgDateGrids(point.grids);
  const at = (label: string) =>
    Object.fromEntries(
      rows.find((r) => r.label.toUpperCase() === label)!.values.flatMap((v, i) => (v === null ? [] : [[`${columns[i].groupLabel} ${columns[i].slotLabel}`, v]])),
    );
  assert.deepEqual(at('WIND GUST (MPH)'), {
    'Mon 12/28/26 1P': 66, 'Mon 12/28/26 4P': 90, 'Mon 12/28/26 7P': 124, 'Mon 12/28/26 10P': 124,
    'Tue 12/29/26 1A': 113, 'Tue 12/29/26 4A': 96, 'Tue 12/29/26 7A': 79,
  });
  assert.equal(at('6 HOUR SNOW')['Mon 12/28/26 4P'], undefined);
  assert.equal(at('6 HOUR SNOW')['Mon 12/28/26 7P'], 6.5);
  assert.equal(at('MIN/MAX TEMP')['Mon 12/28/26 7P'], 28);
  assert.equal(columns[0].groupLabel, 'Sun 12/27/26');
  assert.ok(rows.every((r) => r.values.length === columns.length));
});

test('every row in the saved bulletins lines up with its hours', () => {
  for (const name of ['avg-btv-winter-sample.txt', 'avg-gyx-winter-sample.txt', 'avg-btv-iem-2026-02-10.txt']) {
    for (const point of parseAvgBulletin(readFileSync(path.join(FIX, name), 'utf8'), null, null).points) {
      for (const grid of point.grids) {
        for (const row of grid.rows) assert.ok([0, grid.timeLabels.length].includes(row.values.length), `${name} ${point.title} ${row.label}`);
        assert.equal(grid.dayLabels?.length, grid.timeLabels.length, `${name} ${point.title}`);
      }
    }
  }
});
