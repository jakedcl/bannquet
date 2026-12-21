import assert from 'node:assert/strict';
import test from 'node:test';
import {
  nwsAlertChipFromHazards,
  placeHazardsForAlertsStrip,
} from '@/lib/mountain-weather/place-nws-hazards';
import { alertsStripMiddleCopy } from '@/lib/conditions/alerts-strip-summary';
import type { WeatherHazard } from '@/types/weather';

function hazard(event: string, severity: string): WeatherHazard {
  return { id: event, event, severity };
}

test('alert chip picks the highest-severity hazard and counts the rest', () => {
  const chip = nwsAlertChipFromHazards([
    hazard('Wind Advisory', 'Minor'),
    hazard('High Wind Warning', 'Severe'),
  ]);
  assert.deepEqual(chip, { event: 'High Wind Warning', more: 1 });
});

test('place strip copy uses only this place hazards, not regional totals', () => {
  const copy = alertsStripMiddleCopy(
    placeHazardsForAlertsStrip([
      { id: '1', event: 'Winter Weather Advisory', severity: 'Moderate', areaDesc: 'Summits' },
    ]),
  );
  assert.equal(copy.desktopLg, 'Winter Weather Advisory — Summits');
});