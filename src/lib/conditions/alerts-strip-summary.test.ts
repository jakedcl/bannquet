import assert from 'node:assert/strict';
import test from 'node:test';
import { alertEventCounts, alertsStripMiddleCopy } from './alerts-strip-summary';

test('alertEventCounts orders by severity level then count', () => {
  const grouped = alertEventCounts([
    { event: 'Winter Weather Advisory' },
    { event: 'Winter Weather Advisory' },
    { event: 'Gale Warning' },
    { event: 'Small Craft Advisory' },
    { event: 'Small Craft Advisory' },
    { event: 'Small Craft Advisory' },
  ]);
  assert.equal(grouped[0].event, 'Gale Warning');
  assert.equal(grouped[0].count, 1);
  assert.equal(grouped[1].event, 'Small Craft Advisory');
  assert.equal(grouped[1].count, 3);
});

test('alertsStripMiddleCopy shows top types on desktop and one line on mobile', () => {
  const alerts = [
    { event: 'Gale Warning', areaDesc: null },
    { event: 'Gale Warning', areaDesc: null },
    { event: 'Winter Weather Advisory', areaDesc: null },
    { event: 'Winter Weather Advisory', areaDesc: null },
    { event: 'Small Craft Advisory', areaDesc: null },
  ];
  const copy = alertsStripMiddleCopy(alerts as Parameters<typeof alertsStripMiddleCopy>[0]);
  assert.equal(copy.mobile, 'Gale Warning (2)');
  assert.match(copy.desktopMd, /Gale Warning \(2\)/);
  assert.match(copy.desktopLg, /Winter Weather Advisory \(2\)/);
});

test('alertsStripMiddleCopy uses area for a single alert', () => {
  const copy = alertsStripMiddleCopy([
    { event: 'Wind Advisory', areaDesc: 'Northern Berkshire' },
  ] as Parameters<typeof alertsStripMiddleCopy>[0]);
  assert.equal(copy.desktopLg, 'Wind Advisory — Northern Berkshire');
});