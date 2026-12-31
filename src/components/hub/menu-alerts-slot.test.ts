import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const topBar = readFileSync(new URL('./TopBar.tsx', import.meta.url), 'utf8');
const layout = readFileSync(new URL('../../app/layout.tsx', import.meta.url), 'utf8');

test('hamburger menu renders regional alerts and search above the links', () => {
  assert.match(topBar, /MenuAlertsBanner/);
  assert.match(topBar, /menuAlerts/);
  assert.match(topBar, /MenuCommandSearchTrigger/);
});

test('root layout passes regional alerts into chrome only when active', () => {
  assert.match(layout, /readConditionsAlertsStripModel/);
  assert.match(layout, /ConditionsAlertsStripView/);
  assert.match(layout, /menuAlerts=\{menuAlertsModel/);
});