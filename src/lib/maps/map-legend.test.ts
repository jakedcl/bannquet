import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyCheckedLegendIds,
  clearMapLegendCheckedIds,
  defaultCheckedLegendIds,
  flattenMapLegendRows,
  groupMapLegendRows,
  loadMapLegendCheckedIds,
  readMapLegendStoredIds,
  mapLegendStorageKey,
  resolveMapLegendCheckedIds,
  saveMapLegendCheckedIds,
  setLegendGroupChecked,
  setLegendRowChecked,
  toggleLegendRowId,
  type MapLegendRowBase,
  type StorageLike,
} from './map-legend';

function makeMemoryStorage(): StorageLike {
  const data = new Map<string, string>();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
    removeItem: (key) => {
      data.delete(key);
    },
  };
}

function makeThrowingStorage(): StorageLike {
  return {
    getItem: () => {
      throw new Error('SecurityError');
    },
    setItem: () => {
      throw new Error('QuotaExceededError');
    },
    removeItem: () => {
      throw new Error('SecurityError');
    },
  };
}

const SAMPLE_ROWS: MapLegendRowBase[] = [
  { id: 'river', label: 'River gauge', swatch: { kind: 'line', color: '#1a6b8a' }, count: 12, checked: true, group: 'conditions' },
  { id: 'lake', label: 'Lake', swatch: { kind: 'dot', color: '#2d6a4f' }, count: 8, checked: false, group: 'conditions' },
  { id: 'access', label: 'Boat access', swatch: { kind: 'dot', color: '#2a5a6e' }, checked: true, group: 'access' },
  { id: 'stocked', label: 'Stocked stream', swatch: { kind: 'line', color: '#c45c26', dashed: true }, checked: false, group: 'stocking' },
];

test('groupMapLegendRows returns empty array for empty input', () => {
  assert.deepEqual(groupMapLegendRows([]), []);
});

test('groupMapLegendRows puts ungrouped rows in a single section with null label', () => {
  const rows: MapLegendRowBase[] = [
    { id: 'pins', label: 'Pins', swatch: { kind: 'dot', color: '#c0392b' }, checked: true },
    { id: 'routes', label: 'Routes', swatch: { kind: 'line', color: '#1f4e9c' }, checked: true },
  ];
  const sections = groupMapLegendRows(rows);
  assert.equal(sections.length, 1);
  assert.equal(sections[0].label, null);
  assert.equal(sections[0].defaultOpen, true);
  assert.deepEqual(
    sections[0].rows.map((r) => r.id),
    ['pins', 'routes'],
  );
});

test('groupMapLegendRows orders by group specs, skips empty groups, and appends unknown groups', () => {
  const rows: MapLegendRowBase[] = [
    { id: 'loose', label: 'Loose', swatch: { kind: 'dot', color: '#111111' }, checked: true },
    ...SAMPLE_ROWS,
    { id: 'extra', label: 'Extra', swatch: { kind: 'fill', color: '#222222' }, checked: false, group: 'custom' },
  ];

  const sections = groupMapLegendRows(rows, [
    { id: 'empty-group', label: 'Empty' },
    { id: 'access', label: 'Access' },
    { id: 'conditions', label: 'Conditions', defaultOpen: true },
    { id: 'stocking', label: 'Stocking' },
  ]);

  assert.deepEqual(
    sections.map((s) => ({ id: s.id, label: s.label, ids: s.rows.map((r) => r.id) })),
    [
      { id: '__ungrouped__', label: null, ids: ['loose'] },
      { id: 'access', label: 'Access', ids: ['access'] },
      { id: 'conditions', label: 'Conditions', ids: ['river', 'lake'] },
      { id: 'stocking', label: 'Stocking', ids: ['stocked'] },
      { id: 'custom', label: 'custom', ids: ['extra'] },
    ],
  );
  assert.equal(sections[2].defaultOpen, true);
});

test('groupMapLegendRows opens first grouped section by default when no groups spec given', () => {
  const sections = groupMapLegendRows(SAMPLE_ROWS);
  assert.deepEqual(
    sections.map((s) => ({ id: s.id, defaultOpen: s.defaultOpen })),
    [
      { id: 'conditions', defaultOpen: true },
      { id: 'access', defaultOpen: false },
      { id: 'stocking', defaultOpen: false },
    ],
  );
});

test('flattenMapLegendRows drops group headers and keeps section order', () => {
  const rows: MapLegendRowBase[] = [
    { id: 'loose', label: 'Loose', swatch: { kind: 'dot', color: '#111111' }, checked: true },
    ...SAMPLE_ROWS,
  ];
  assert.deepEqual(
    flattenMapLegendRows(rows, [
      { id: 'access', label: 'Access' },
      { id: 'conditions', label: 'Conditions' },
      { id: 'stocking', label: 'Stocking' },
    ]).map((row) => row.id),
    ['loose', 'access', 'river', 'lake', 'stocked'],
  );
});

test('toggle helpers return new Sets without mutating input', () => {
  const initial = new Set(['river', 'access']);
  const toggledOff = toggleLegendRowId(initial, 'river');
  assert.deepEqual([...toggledOff], ['access']);
  assert.deepEqual([...initial], ['river', 'access']);

  const toggledOn = toggleLegendRowId(toggledOff, 'lake');
  assert.deepEqual([...toggledOn].sort(), ['access', 'lake']);

  const setChecked = setLegendRowChecked(initial, 'lake', true);
  assert.equal(setChecked.has('lake'), true);
  const setUnchecked = setLegendRowChecked(setChecked, 'access', false);
  assert.equal(setUnchecked.has('access'), false);
});

test('setLegendGroupChecked toggles all rows in a group', () => {
  const initial = new Set(['river', 'access']);
  const allConditionsOn = setLegendGroupChecked(initial, SAMPLE_ROWS, 'conditions', true);
  assert.deepEqual([...allConditionsOn].sort(), ['access', 'lake', 'river']);

  const allConditionsOff = setLegendGroupChecked(allConditionsOn, SAMPLE_ROWS, 'conditions', false);
  assert.deepEqual([...allConditionsOff], ['access']);
});

test('defaultCheckedLegendIds and applyCheckedLegendIds sync row checked flags', () => {
  const defaults = defaultCheckedLegendIds(SAMPLE_ROWS);
  assert.deepEqual([...defaults].sort(), ['access', 'river']);

  const updated = applyCheckedLegendIds(SAMPLE_ROWS, new Set(['lake', 'stocked']));
  assert.deepEqual(
    updated.map((r) => [r.id, r.checked]),
    [
      ['river', false],
      ['lake', true],
      ['access', false],
      ['stocked', true],
    ],
  );
});

test('localStorage persistence saves, loads, isolates per map, and clears', () => {
  const storage = makeMemoryStorage();
  assert.equal(mapLegendStorageKey('fishing'), 'bannquet:map-legend:fishing');

  assert.equal(saveMapLegendCheckedIds('fishing', new Set(['river', 'lake']), storage), true);
  assert.equal(saveMapLegendCheckedIds('weather', new Set(['places']), storage), true);

  assert.deepEqual(
    [...loadMapLegendCheckedIds('fishing', ['river'], undefined, storage)],
    ['river', 'lake'],
  );
  assert.deepEqual(
    [...loadMapLegendCheckedIds('weather', ['places', 'avalanche'], undefined, storage)],
    ['places'],
  );

  assert.equal(clearMapLegendCheckedIds('fishing', storage), true);
  assert.deepEqual(
    [...loadMapLegendCheckedIds('fishing', ['river'], undefined, storage)],
    ['river'],
  );
});

test('readMapLegendStoredIds returns null when missing and [] when explicitly empty', () => {
  const storage = makeMemoryStorage();
  assert.equal(readMapLegendStoredIds('map', storage), null);
  saveMapLegendCheckedIds('map', [], storage);
  assert.deepEqual(readMapLegendStoredIds('map', storage), []);
});

test('loadMapLegendCheckedIds preserves explicitly empty array and filters stale IDs', () => {
  const storage = makeMemoryStorage();
  saveMapLegendCheckedIds('fishing', [], storage);

  const emptyLoaded = loadMapLegendCheckedIds('fishing', ['river', 'access'], undefined, storage);
  assert.equal(emptyLoaded.size, 0);

  saveMapLegendCheckedIds('fishing', ['river', 'removed-layer'], storage);
  const resolved = resolveMapLegendCheckedIds('fishing', SAMPLE_ROWS, storage);
  assert.deepEqual([...resolved], ['river']);
});

test('localStorage persistence falls back cleanly when storage throws, is invalid, or is absent', () => {
  const throwing = makeThrowingStorage();
  assert.equal(saveMapLegendCheckedIds('fishing', ['river'], throwing), false);
  assert.equal(clearMapLegendCheckedIds('fishing', throwing), false);
  assert.deepEqual(
    [...loadMapLegendCheckedIds('fishing', ['river', 'access'], undefined, throwing)],
    ['river', 'access'],
  );

  const corrupt = makeMemoryStorage();
  corrupt.setItem(mapLegendStorageKey('fishing'), '{not-valid-json');
  assert.deepEqual(
    [...loadMapLegendCheckedIds('fishing', ['river'], undefined, corrupt)],
    ['river'],
  );

  corrupt.setItem(mapLegendStorageKey('fishing'), JSON.stringify({ river: true }));
  assert.deepEqual(
    [...loadMapLegendCheckedIds('fishing', ['river'], undefined, corrupt)],
    ['river'],
  );

  // When global localStorage is absent (Node test env without mock), fallback still works
  assert.equal(saveMapLegendCheckedIds('fishing', ['river']), false);
  assert.deepEqual(
    [...resolveMapLegendCheckedIds('fishing', SAMPLE_ROWS)],
    ['access', 'river'].sort().length ? ['river', 'access'] : [],
  );
});

test('loadMapLegendCheckedIds works with global localStorage when present and throwing', () => {
  const prev = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  try {
    const mem = makeMemoryStorage();
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: mem });
    assert.equal(saveMapLegendCheckedIds('backcountry', new Set(['trail'])), true);
    assert.deepEqual(
      [...loadMapLegendCheckedIds('backcountry', ['trail', 'shelter'])],
      ['trail'],
    );

    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('localStorage disabled');
      },
    });
    assert.equal(saveMapLegendCheckedIds('backcountry', new Set(['trail'])), false);
    assert.deepEqual(
      [...loadMapLegendCheckedIds('backcountry', ['trail', 'shelter'])],
      ['trail', 'shelter'],
    );
  } finally {
    if (prev) {
      Object.defineProperty(globalThis, 'localStorage', prev);
    } else {
      delete (globalThis as { localStorage?: unknown }).localStorage;
    }
  }
});
