import { rememberTtl } from '@/lib/ttl-memo';

class PartialResult<T> {
  constructor(readonly value: T) {}
}

/**
 * Like rememberTtl, but a result built while a core source was down is returned and not kept, so the next
 * question fetches again instead of reusing a thin answer for the whole TTL (a cold start right after a deploy).
 */
export async function rememberUnlessPartial<T>(
  key: string,
  ttlMs: number,
  load: () => Promise<{ value: T; partial: boolean }>,
): Promise<T> {
  try {
    return await rememberTtl(key, ttlMs, async () => {
      const built = await load();
      if (built.partial) throw new PartialResult(built.value);
      return built.value;
    });
  } catch (err) {
    if (err instanceof PartialResult) return err.value as T;
    throw err;
  }
}

/** Resolves to the fallback when the promise is slower than ms (the promise keeps running and may warm a cache). */
export function withDeadline<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise<T>((resolve) => {
    const timer = setTimeout(() => resolve(fallback), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      () => {
        clearTimeout(timer);
        resolve(fallback);
      },
    );
  });
}

/** Runs fn over items with at most `limit` running at once, keeping order. */
export async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const index = next;
      next += 1;
      out[index] = await fn(items[index]!);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}
