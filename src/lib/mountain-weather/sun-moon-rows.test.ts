import assert from 'node:assert/strict';
import test from 'node:test';
import type { UsnoDaySky } from './sky-types';
import { sunMoonFromDay } from './sun-moon-rows';

const day = {
  dateEt: '2026-12-10', dayOfWeek: 'Thursday', year: 2026, month: 12, day: 10, tzLabel: 'EST', isDst: false, label: null,
  curphase: 'Waxing Gibbous', fracillum: '83%', closestPhase: null,
  sunEvents: [
    { phen: 'Begin Civil Twilight', time: '06:41', display: '6:41 a.m.', marker: 'ST' },
    { phen: 'Rise', time: '07:12', display: '7:12 a.m.', marker: 'ST' },
    { phen: 'Set', time: '16:21', display: '4:21 p.m.', marker: 'ST' },
  ],
  moonEvents: [], dayLength: '9h 9m', sourceUrl: '',
} as UsnoDaySky;

test('sunrise, sunset and moon come from the USNO fields', () => {
  const row = sunMoonFromDay({ id: 'a', name: 'A', href: '/a', state: 'ny', sectionTitle: 'S' }, day);
  assert.equal(row.sunrise, '7:12 a.m.');
  assert.equal(row.sunset, '4:21 p.m.');
  assert.equal(row.moonPhase, 'Waxing Gibbous');
});
