import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const content = readFileSync(
  new URL('./MountainPlacePageContent.tsx', import.meta.url),
  'utf8',
);

test('place tab row no longer mounts PlaceNwsAlertChip beside the switcher', () => {
  assert.doesNotMatch(content, /PlaceNwsAlertChip/);
  assert.match(content, /PlaceConditionsAlertsStrip/);
});