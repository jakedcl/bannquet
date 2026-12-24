import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { decideGitSync, gitRepoFingerprint } from '@/lib/catalog/git-repo-fingerprint';
import { buildGitCatalogSyncSeed } from '@/lib/catalog/git-catalog-sync-seed';

describe('gitRepoFingerprint', () => {
  it('is stable when object keys are reordered', () => {
    assert.equal(gitRepoFingerprint({ b: 1, a: 2 }), gitRepoFingerprint({ a: 2, b: 1 }));
  });

  it('changes when a watched value changes', () => {
    assert.notEqual(gitRepoFingerprint({ name: 'Marcy' }), gitRepoFingerprint({ name: 'Mount Marcy' }));
  });
});

describe('decideGitSync', () => {
  const git = 'aaa';

  it('inserts when the database has no row', () => {
    assert.equal(
      decideGitSync({ gitFingerprint: git, storedFingerprint: null, rowExists: false, dbFingerprint: null }),
      'insert',
    );
  });

  it('skips when the stored git fingerprint still matches', () => {
    assert.equal(
      decideGitSync({ gitFingerprint: git, storedFingerprint: git, rowExists: true, dbFingerprint: 'edited' }),
      'skip',
    );
  });

  it('backfills a null fingerprint when Postgres already matches git', () => {
    assert.equal(
      decideGitSync({ gitFingerprint: git, storedFingerprint: null, rowExists: true, dbFingerprint: git }),
      'backfill',
    );
  });

  it('upserts when the git fingerprint changed', () => {
    assert.equal(
      decideGitSync({ gitFingerprint: 'bbb', storedFingerprint: git, rowExists: true, dbFingerprint: git }),
      'upsert',
    );
  });

  it('upserts a stale null-fingerprint row so git catch-up can land', () => {
    assert.equal(
      decideGitSync({ gitFingerprint: git, storedFingerprint: null, rowExists: true, dbFingerprint: 'old' }),
      'upsert',
    );
  });
});

describe('buildGitCatalogSyncSeed', () => {
  it('covers places, challenges, mountains, peaks, and POI from git', () => {
    const seed = buildGitCatalogSyncSeed();
    assert.equal(seed.blobs.length, 3);
    assert.ok(seed.mountainPlaces.length >= 90);
    assert.ok(seed.mountainEntries.length >= 90);
    assert.ok(seed.peakEntries.length >= 140);
    assert.ok(seed.mountainPeaks.length >= 140);
    assert.equal(seed.poi.length, 170);
    assert.ok(seed.poi.some((row) => row.kind === 'freshwater' && row.displayName === 'East Branch Penobscot'));
  });
});
