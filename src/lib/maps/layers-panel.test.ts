import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { weatherLegendPanelSections } from './layers-panel';

const root = resolve(import.meta.dirname, '../..');

test('legacy map layer menus removed', () => {
  for (const rel of [
    'src/components/map/MapLayersControl.tsx',
    'src/components/map/BasemapLegendMenu.tsx',
    'src/components/fishing/FishingMap.tsx',
  ]) {
    assert.equal(existsSync(resolve(root, rel)), false, rel);
  }
});

test('weatherLegendPanelSections nests station sub-toggles', () => {
  const sections = weatherLegendPanelSections([
    { id: 'places', label: 'Places', count: 3, enabled: true },
    { id: 'stations', label: 'Stations', count: 10, enabled: true },
    { id: 'station:summit', label: 'Summit', count: 2, enabled: true },
  ]);
  const stationSection = sections.find((s) => s.id === 'weather-stations');
  assert.ok(stationSection);
  assert.equal(stationSection!.toggles.length, 2);
  assert.equal(stationSection!.toggles[1].sub, true);
});