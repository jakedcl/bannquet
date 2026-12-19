import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { WebcamDef } from '@/lib/mountain-weather/webcam-def';
import { webcamRepoFingerprint } from '@/lib/catalog/webcam-repo-fingerprint';

const base: WebcamDef = {
  id: 'test-cam',
  name: 'Test',
  operator: 'Op',
  hostCredit: null,
  terms: 'reuse-ok',
  termsNote: null,
  presentation: 'link',
  viewUrl: 'https://example.com',
  embedUrl: null,
  stillUrl: null,
  stillCredit: null,
  sourceId: null,
  kind: 'measured',
  state: 'NY',
  elevationFt: null,
  about: 'About',
  lat: null,
  lon: null,
  placeIds: ['b', 'a'],
  excludePlaceIds: [],
  stationIds: [],
  dynamic: true,
};

describe('webcamRepoFingerprint', () => {
  it('is stable for the same definition', () => {
    assert.equal(webcamRepoFingerprint(base), webcamRepoFingerprint({ ...base }));
  });

  it('changes when a watched field changes', () => {
    const a = webcamRepoFingerprint(base);
    const b = webcamRepoFingerprint({ ...base, viewUrl: 'https://example.com/other' });
    assert.notEqual(a, b);
  });

  it('ignores array order in placeIds', () => {
    const a = webcamRepoFingerprint({ ...base, placeIds: ['a', 'b'] });
    const b = webcamRepoFingerprint({ ...base, placeIds: ['b', 'a'] });
    assert.equal(a, b);
  });
});