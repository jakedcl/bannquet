import assert from 'node:assert/strict';
import test from 'node:test';
import { decodeCompassEssFields } from '@/lib/mountain-weather/parse/compass-ess-units';

test('decodeCompassEssFields documents TMDD tenths', () => {
  const fields = decodeCompassEssFields({ airTemp: -10, visibility: 20000, barometricPressure: 9987 });
  assert.match(fields.airTemp.display ?? '', /30\.2°F/);
  assert.match(fields.visibility.display ?? '', /12\.4 mi/);
  assert.match(fields.barometricPressure.display ?? '', /998\.7 hPa/);
});
test('Compass wind is tenths of a metre per second, shown in mph', () => {
  // Franconia Notch, 2026-11-30 22:39 UTC: Compass sent 112; IEM, which states its units, had 21.0 kt (24 mph) for the same station.
  assert.equal(decodeCompassEssFields({ windSpeed: 112 }).windSpeed.display, '25 mph');
  assert.equal(decodeCompassEssFields({ windSpeed: 32 }).windSpeed.display, '7 mph');
  assert.equal(decodeCompassEssFields({ windSpeed: 0 }).windSpeed.display, '0 mph');
  assert.equal(decodeCompassEssFields({ windSpeed: 'x' }).windSpeed.display, null);
});
