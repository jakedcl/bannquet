import { unstable_cache } from 'next/cache';
import { rememberTtl } from '@/lib/ttl-memo';

/**
 * Next's data cache answers the first visitor after a quiet spell with whatever it last saved, however old, and
 * refreshes behind them. Fine for a list; wrong for a reading shown as "now". These helpers fetch again, in line,
 * when the saved copy is older than a limit, and keep the saved copy if that fetch fails.
 */
export function savedTooLongAgo(savedAtMs: number | undefined, maxAgeSeconds: number, now = Date.now()): boolean {
  return savedAtMs !== undefined && now - savedAtMs > maxAgeSeconds * 1000;
}

export function boundedCache<A extends (string | number)[], T>(
  load: (...args: A) => Promise<T>,
  keyParts: string[],
  options: { revalidate: number; maxAgeSeconds: number },
): (...args: A) => Promise<T> {
  const read = async (...args: A) => ({ savedAtMs: Date.now(), value: await load(...args) });
  const cached = unstable_cache(read, keyParts, { revalidate: options.revalidate });
  return async (...args: A) => {
    const saved = await cached(...args);
    if (!savedTooLongAgo(saved.savedAtMs, options.maxAgeSeconds)) return saved.value;
    try {
      const key = ['bounded', ...keyParts, ...args.map(String)].join('\0');
      return (await rememberTtl(key, options.revalidate * 1000, () => read(...args))).value;
    } catch {
      return saved.value;
    }
  };
}
