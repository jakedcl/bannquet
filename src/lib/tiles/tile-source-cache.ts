import { mkdirSync, readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';

type CacheEnvelope<T> = {
  builtAt: string;
  body: T;
};

/** Per-upstream snapshots from the last successful tile build (workflow artifact or local dist/). */
export function loadTileSourceCache<T>(cacheDir: string): Map<string, T> {
  const out = new Map<string, T>();
  if (!existsSync(cacheDir)) return out;
  for (const name of readdirSync(cacheDir)) {
    if (!name.endsWith('.json')) continue;
    const sourceId = name.slice(0, -'.json'.length);
    try {
      const raw = JSON.parse(readFileSync(path.join(cacheDir, name), 'utf8')) as CacheEnvelope<T>;
      out.set(sourceId, raw.body);
    } catch {
      // Ignore corrupt cache entries; the next good fetch replaces them.
    }
  }
  return out;
}

export function saveTileSourceCache<T>(cacheDir: string, entries: Map<string, T>): void {
  mkdirSync(cacheDir, { recursive: true });
  const builtAt = new Date().toISOString();
  for (const [sourceId, body] of entries) {
    const file = path.join(cacheDir, `${sourceId}.json`);
    writeFileSync(file, JSON.stringify({ builtAt, body } satisfies CacheEnvelope<T>));
  }
}