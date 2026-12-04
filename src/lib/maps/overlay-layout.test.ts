import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import {
  CLOSED_PANELS,
  defaultLegendOpen,
  enforceSheet,
  loadMapLegendOpen,
  mapLegendOpenKey,
  panelsAllowed,
  saveMapLegendOpen,
  setPanelOpen,
  stackVisible,
} from './overlay-layout';

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  };
}

test('phone: opening one primary panel closes the other', () => {
  const layers = setPanelOpen(CLOSED_PANELS, 'layers', true, true);
  assert.deepEqual(layers, { layers: true, legend: false });
  const legend = setPanelOpen(layers, 'legend', true, true);
  assert.deepEqual(legend, { layers: false, legend: true });
});

test('desktop: Layers and Legend can both be open', () => {
  const both = setPanelOpen({ layers: true, legend: false }, 'legend', true, false);
  assert.deepEqual(both, { layers: true, legend: true });
});

test('closing a panel leaves the other alone, and a no-op returns the same object', () => {
  const open = { layers: true, legend: true };
  assert.deepEqual(setPanelOpen(open, 'layers', false, false), { layers: false, legend: true });
  assert.equal(setPanelOpen(open, 'layers', true, false), open);
});

test('phone: a raised search sheet closes panels and a full sheet hides the stack', () => {
  assert.equal(panelsAllowed('peek', true), true);
  assert.equal(panelsAllowed('half', true), false);
  assert.equal(panelsAllowed('full', true), false);
  assert.equal(panelsAllowed('full', false), true);
  const open = { layers: true, legend: false };
  assert.equal(enforceSheet(open, 'peek', true), open);
  assert.deepEqual(enforceSheet(open, 'half', true), CLOSED_PANELS);
  assert.equal(enforceSheet(open, 'half', false), open);
  assert.equal(stackVisible('half', true), true);
  assert.equal(stackVisible('full', true), false);
  assert.equal(stackVisible('full', false), true);
});

test('legend open state persists under its own key per map', () => {
  assert.equal(mapLegendOpenKey('fishing'), 'bannquet:map-legend-open:fishing');
  const storage = memoryStorage({ 'bannquet:map-legend:fishing': '["a","b"]' });
  assert.equal(loadMapLegendOpen('fishing', storage), null);
  assert.equal(saveMapLegendOpen('fishing', true, storage), true);
  assert.equal(loadMapLegendOpen('fishing', storage), true);
  assert.equal(loadMapLegendOpen('weather', storage), null);
  assert.equal(storage.data.get('bannquet:map-legend:fishing'), '["a","b"]', 'checked rows untouched');
  assert.equal(saveMapLegendOpen('fishing', false, storage), true);
  assert.equal(loadMapLegendOpen('fishing', storage), false);
});

test('legend default: open on desktop, closed chip on phones', () => {
  assert.equal(defaultLegendOpen(false), true);
  assert.equal(defaultLegendOpen(true), false);
});

test('legend open state is null when storage is missing, junk, or throws', () => {
  assert.equal(loadMapLegendOpen('x', memoryStorage({ [mapLegendOpenKey('x')]: 'maybe' })), null);
  const broken = {
    getItem: () => {
      throw new Error('blocked');
    },
    setItem: () => {
      throw new Error('blocked');
    },
    removeItem: () => {},
  };
  assert.equal(loadMapLegendOpen('x', broken), null);
  assert.equal(saveMapLegendOpen('x', true, broken), false);
});

/**
 * Overlay positioning has one owner: MapOverlayLayout + map-overlay.css. Map screens and their panels put things
 * in slots; they do not position or stack themselves. (Canvases, the sheet and the layout itself are exempt.)
 */
test('map screens use overlay slots, not ad hoc absolute/fixed/z-index', () => {
  const root = resolve(import.meta.dirname, '../../..');
  const files = [
    'src/components/map/MapExplorer.tsx',
    'src/components/weather/WeatherMapExplorer.tsx',
    'src/components/map/MapLegend.tsx',
    'src/components/map/MapLayersPanel.tsx',
    'src/components/map/MapProfileHubSearch.tsx',
  ];
  const banned = /(?:^|[\s"'`:])(?:absolute|fixed|sticky|z-\d+|z-\[[^\]]+\]|inset-[^\s"'`]+|top-\[[^\]]+\]|bottom-\[[^\]]+\])(?=[\s"'`])/;
  for (const rel of files) {
    const source = readFileSync(resolve(root, rel), 'utf8');
    const hit = source.split('\n').findIndex((line) => banned.test(line) && /class(Name)?=|`|'/.test(line));
    assert.equal(hit, -1, `${rel}:${hit + 1} positions itself; use a MapOverlayLayout slot (see AGENTS.md map system)`);
  }
});
