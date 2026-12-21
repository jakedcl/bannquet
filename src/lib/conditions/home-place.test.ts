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
  assert.equal(parseHomePlaceTab('radar'), 'radar');
  assert.equal(parseHomePlaceTab('stations'), 'forecast');
});

test('directory request without place context', () => {
  assert.equal(isConditionsDirectoryRequest({ tab: 'stations' }, null), true);
  assert.equal(isConditionsDirectoryRequest({}, null), false);
  assert.equal(isConditionsDirectoryRequest({ tab: 'now' }, null), true);
  assert.equal(isConditionsDirectoryRequest({ tab: 'now', place: 'mount-washington' }, null), false);
  assert.equal(isConditionsDirectoryRequest({ tab: 'now' }, 'mount-washington'), false);
  assert.equal(isConditionsDirectoryRequest({ tab: 'radar' }, null), true);
});

test('homePlaceHref keeps place param for tab switches', () => {
  assert.equal(homePlaceHref('mount-washington'), '/?place=mount-washington');
  assert.equal(homePlaceHref('mount-washington', 'now'), '/?place=mount-washington&tab=now');
});