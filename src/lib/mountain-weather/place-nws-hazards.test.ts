import assert from 'node:assert/strict';
import test from 'node:test';
import { nwsAlertChipFromHazards } from '@/lib/mountain-weather/place-nws-hazards';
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