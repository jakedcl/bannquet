/** Node tests use Postgres directly (no Next `unstable_cache`). Set in CI after migrate + catalog:import. */
export function catalogUsesDirectPostgresReads(): boolean {
  return process.env.BANNQUET_CATALOG_DIRECT === '1';
}

const directReadMemo = new Map<string, Promise<unknown>>();

/** One in-process cache per key when `BANNQUET_CATALOG_DIRECT=1` (speeds up test suites). */
export function memoCatalogDirectRead<T>(key: string, read: () => Promise<T>): Promise<T> {
  if (!catalogUsesDirectPostgresReads()) {
    return read();
  }
  let pending = directReadMemo.get(key);
  if (!pending) {
    pending = read();
    directReadMemo.set(key, pending);
  }
  return pending as Promise<T>;
}