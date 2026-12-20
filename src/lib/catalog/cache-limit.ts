/** Next.js Data Cache rejects serialized entries at or above this size. */
export const NEXT_DATA_CACHE_MAX_BYTES = 2_000_000;

export function jsonUtf8Bytes(value: unknown): number {
  return Buffer.byteLength(JSON.stringify(value), 'utf8');
}

export function assertUnderNextDataCacheLimit(value: unknown, label: string, maxBytes = NEXT_DATA_CACHE_MAX_BYTES): void {
  const bytes = jsonUtf8Bytes(value);
  if (bytes >= maxBytes) {
    throw new Error(`${label} cache payload ${bytes} bytes exceeds Next.js ${maxBytes} byte limit`);
  }
}