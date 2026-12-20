import assert from 'node:assert/strict';
import test from 'node:test';
import { alertShownIn, alertWhere, parseAlertsView } from './alert-where';

test('marine and shore alerts are Water', () => {
  for (const e of ['Small Craft Advisory', 'Gale Warning', 'Coastal Flood Advisory', 'Rip Current Statement', 'Special Marine Warning', 'Storm Warning', 'Hurricane Force Wind Warning']) {
    assert.equal(alertWhere(e), 'Water', e);
  }
});

test('floods, high wind and wind advisory are Both; winter weather is Land', () => {
  assert.equal(alertWhere('Flood Watch'), 'Both');
  assert.equal(alertWhere('Flash Flood Warning'), 'Both');
  assert.equal(alertWhere('High Wind Warning'), 'Both');
  assert.equal(alertWhere('Wind Advisory'), 'Both');
  assert.equal(alertWhere('Winter Storm Warning'), 'Land');
  assert.equal(alertWhere('Wind Chill Advisory'), 'Land');
});

test('a side shows its own alerts and the Both ones', () => {
  assert.equal(alertShownIn('Both', 'land'), true);
  assert.equal(alertShownIn('Water', 'land'), false);
  assert.equal(alertShownIn('Water', 'water'), true);
  assert.equal(alertShownIn('Land', 'land'), true);
  assert.equal(parseAlertsView('water'), 'water');
  assert.equal(alertShownIn('Land', 'all'), true);
  assert.equal(alertShownIn('Water', 'all'), true);
  assert.equal(parseAlertsView('land'), 'land');
  assert.equal(parseAlertsView('all'), 'all');
  assert.equal(parseAlertsView(undefined), 'all');
});
