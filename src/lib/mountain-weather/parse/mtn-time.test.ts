import assert from 'node:assert/strict';
import test from 'node:test';
import type { MtnEnhancedPoint } from '@/lib/mountain-weather/mtn-point-types';
import { fixDayAheadCycle, parseCycleStartNy, formatMtnHourEt } from '@/lib/mountain-weather/parse/mtn-time';

test('parseCycleStartNy matches America/New_York wall clock when TZ=UTC', () => {
  const prev = process.env.TZ;
  process.env.TZ = 'UTC';
  const start = parseCycleStartNy('2026,10,13,18');
  if (prev === undefined) delete process.env.TZ;
  else process.env.TZ = prev;
  assert.ok(start);
  const hourEt = Number(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York',
      hour: 'numeric',
      hour12: false,
    }).format(start),
  );
  assert.equal(hourEt, 18);
  const label = formatMtnHourEt(start);
  assert.match(label, /Nov 13/);
});

test('an Albany evening file dated a day ahead is moved back; a normal file is left alone', () => {
  const point = (raw: string) => {
    const cycleStart = parseCycleStartNy(raw);
    return { cycleStart, hourly: [{ time: cycleStart, label: '' }] } as unknown as MtnEnhancedPoint;
  };
  const issued = '2026-12-28T00:50:57.000Z'; // Dec 27, 7:50 PM ET
  const fixed = fixDayAheadCycle(point('2026,11,28,19'), issued);
  assert.equal(new Date(fixed.cycleStart!).toISOString(), '2026-12-28T00:00:00.000Z');
  assert.equal(fixed.hourly[0].label, 'Dec 27, 7 PM');
  const morning = point('2026,11,28,6');
  assert.equal(fixDayAheadCycle(morning, issued), morning);
});
