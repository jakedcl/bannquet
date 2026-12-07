/**
 * In-process TTL memo for values that are also stored in Next's data cache
 * (`unstable_cache`). A memory hit skips the Data Cache lookup, which Vercel
 * records as an Observability Plus event (cache-get / cache-set).
 *
 * Warm Fluid instances keep hits across requests. Cold instances still fall
 * through to `unstable_cache`. Failed loads are not stored. Entries evict
 * when they expire or when the map exceeds `maxEntries`.
 */

type Entry<T> = { expiresAt: number; value: T };

const DEFAULT_MAX_ENTRIES = 500;

const store = new Map<string, Entry<unknown>>();
const inflight = new Map<string, Promise<unknown>>();

function evictIfNeeded(maxEntries: number): void {
  if (store.size < maxEntries) return;
  const now = Date.now();
  for (const [key, entry] of store) {
    if (entry.expiresAt <= now) store.delete(key);
  }
  if (store.size < maxEntries) return;
  const overflow = store.size - maxEntries + 1;
  let removed = 0;
  for (const key of store.keys()) {
    store.delete(key);
    removed += 1;
    if (removed >= overflow) break;
  }
}

/** Test-only: drop every stored and in-flight entry. */
export function clearTtlMemo(): void {
  store.clear();
  inflight.clear();
}

export async function rememberTtl<T>(
  key: string,
  ttlMs: number,
  load: () => Promise<T>,
  options?: { maxEntries?: number },
): Promise<T> {
  const now = Date.now();
  const cached = store.get(key) as Entry<T> | undefined;
  if (cached && cached.expiresAt > now) return cached.value;

  const pending = inflight.get(key) as Promise<T> | undefined;
  if (pending) return pending;

  const promise = load().then((value) => {
    evictIfNeeded(options?.maxEntries ?? DEFAULT_MAX_ENTRIES);
    store.set(key, { expiresAt: Date.now() + ttlMs, value });
    inflight.delete(key);
    return value;
  }, (err: unknown) => {
    inflight.delete(key);
    throw err;
  });
  inflight.set(key, promise);
  return promise;
}
