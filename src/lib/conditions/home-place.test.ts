import assert from 'node:assert/strict';
import test from 'node:test';
import { homePlaceHref } from './home-place-paths';
import {
  isConditionsDirectoryRequest,
  isConditionsDirectoryTab,
  parseHomePlaceTab,
} from './home-place';

test('directory tabs are explicit', () => {
  assert.equal(isConditionsDirectoryTab('stations'), true);
  assert.equal(isConditionsDirectoryTab('places'), true);
  assert.equal(isConditionsDirectoryTab('now'), false);
  assert.equal(isConditionsDirectoryTab(undefined), false);
});

test('home place tab parsing', () => {
  assert.equal(parseHomePlaceTab('now'), 'now');
  assert.equal(parseHomePlaceTab('snow'), 'snow');
  assert.equal(parseHomePlaceTab('radar'), 'radar');
  assert.equal(parseHomePlaceTab('live'), 'now');
  assert.equal(parseHomePlaceTab('stations'), 'forecast');
});

test('snow tab on home is a place tab, not the directory hub', () => {
  assert.equal(isConditionsDirectoryTab('snow'), false);
  assert.equal(
    isConditionsDirectoryRequest({ place: 'mount-washington', tab: 'snow' }, null),
    false,
  );
});

test('directory request without place context', () => {
  assert.equal(isConditionsDirectoryRequest({ tab: 'stations' }, null), true);
  assert.equal(isConditionsDirectoryRequest({}, null), false);
  assert.equal(isConditionsDirectoryRequest({ tab: 'now' }, null), true);
  assert.equal(isConditionsDirectoryRequest({ tab: 'now', place: 'mount-washington' }, null), false);
  assert.equal(isConditionsDirectoryRequest({ tab: 'now' }, 'mount-washington'), false);
  assert.equal(isConditionsDirectoryRequest({ tab: 'radar' }, null), true);
});

test('place param keeps radar on the place page, not the directory hub', () => {
  assert.equal(
    isConditionsDirectoryRequest({ place: 'mount-washington', tab: 'radar' }, null),
    false,
  );
  assert.equal(isConditionsDirectoryRequest({ place: 'mount-washington' }, null), false);
  assert.equal(isConditionsDirectoryRequest({ place: 'mount-washington', tab: 'now' }, null), false);
});

test('homePlaceHref keeps place param for tab switches', () => {
  assert.equal(homePlaceHref('mount-washington'), '/?place=mount-washington');
  assert.equal(homePlaceHref('mount-washington', 'now'), '/?place=mount-washington&tab=now');
  assert.equal(homePlaceHref('mount-washington', 'radar'), '/?place=mount-washington&tab=radar');
  assert.equal(homePlaceHref('mount-washington', 'snow'), '/?place=mount-washington&tab=snow');
});