import assert from 'node:assert/strict';
import test from 'node:test';
import { nwsAlertMatchesCategory, parseAlertsCategory } from './alerts-category';

test('parseAlertsCategory', () => {
  assert.equal(parseAlertsCategory(undefined), 'all');
  assert.equal(parseAlertsCategory('avalanche'), 'avalanche');
  assert.equal(parseAlertsCategory(['fishing']), 'fishing');
  assert.equal(parseAlertsCategory('bogus'), 'all');
});

test('nwsAlertMatchesCategory splits marine from land', () => {
  assert.equal(nwsAlertMatchesCategory('Gale Warning', 'fishing'), true);
  assert.equal(nwsAlertMatchesCategory('Gale Warning', 'weather'), false);
  assert.equal(nwsAlertMatchesCategory('Winter Storm Warning', 'weather'), true);
  assert.equal(nwsAlertMatchesCategory('Winter Storm Warning', 'fishing'), false);
  assert.equal(nwsAlertMatchesCategory('Winter Storm Warning', 'avalanche'), false);
});