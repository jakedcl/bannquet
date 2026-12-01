import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildSaltwaterPickerEntries,
  filterSaltwaterPickerEntries,
  type StationIndexRow,
} from '@/lib/fishing/saltwater-selector';

const sampleStations: StationIndexRow[] = [
  {
    id: '8519436',
    name: 'Great Kills Harbor',
    state: 'NY',
    slug: 'great-kills',
    waterTemp: false,
    popular: true,
  },
  {
    id: '8531680',
    name: 'Sandy Hook',
    state: 'NJ',
    slug: 'sandy-hook',
    waterTemp: true,
    popular: true,
  },
  {
    id: '9999999',
    name: 'Elsewhere',
    state: 'ME',
    slug: null,
    waterTemp: false,
    popular: false,
  },
];

test('pinned stations include Great Kills and Sandy Hook when search is empty', () => {
  const entries = buildSaltwaterPickerEntries(sampleStations, 'ny');
  const shown = filterSaltwaterPickerEntries(entries, '');
  const labels = shown.map((entry) => entry.label);
  assert.ok(labels.some((label) => label.includes('Great Kills')));
  assert.ok(labels.some((label) => label.includes('Sandy Hook')));
});

test('search narrows to matching tide stations and shore spots', () => {
  const entries = buildSaltwaterPickerEntries(sampleStations, 'all');
  const shown = filterSaltwaterPickerEntries(entries, 'faber');
  assert.equal(shown.length, 1);
  assert.equal(shown[0].kind, 'shore');
  assert.match(shown[0].label, /Faber/i);
});

test('every tide entry links to a single station (no all-tides view)', () => {
  const entries = buildSaltwaterPickerEntries(sampleStations, 'all');
  for (const entry of entries.filter((row) => row.kind === 'tide')) {
    assert.match(entry.href, /station=/);
    assert.ok(entry.tideStationId);
  }
});