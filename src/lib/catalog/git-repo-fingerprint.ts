import { createHash } from 'node:crypto';

/** Stable JSON for hashing git catalog snapshots (object key order does not matter). */
export function canonicalJson(value: unknown): string {
  return JSON.stringify(sortValue(value));
}

function sortValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortValue);
  if (value && typeof value === 'object') {
    const input = value as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(input).sort()) {
      out[key] = sortValue(input[key]);
    }
    return out;
  }
  return value;
}

/** SHA-256 of a canonical git catalog payload. */
export function gitRepoFingerprint(value: unknown): string {
  return createHash('sha256').update(canonicalJson(value)).digest('hex');
}

export type GitSyncDecision = 'insert' | 'skip' | 'backfill' | 'upsert';

/**
 * Webcam-style deploy decision: skip when the stored git fingerprint still matches.
 * A null fingerprint on an existing row backfills when Postgres already matches git;
 * if git and Postgres differ and no fingerprint is stored yet, git wins so copies that
 * never received deploy sync (for example curated POI names) catch up once.
 */
export function decideGitSync(opts: {
  gitFingerprint: string;
  storedFingerprint: string | null | undefined;
  rowExists: boolean;
  dbFingerprint: string | null;
}): GitSyncDecision {
  if (!opts.rowExists) return 'insert';
  if (opts.storedFingerprint === opts.gitFingerprint) return 'skip';
  if ((opts.storedFingerprint == null || opts.storedFingerprint === '') && opts.dbFingerprint === opts.gitFingerprint) {
    return 'backfill';
  }
  return 'upsert';
}
