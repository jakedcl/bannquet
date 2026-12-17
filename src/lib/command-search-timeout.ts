/** Per-source ceiling when building the command-search index on serverless. */
export const COMMAND_SEARCH_SLICE_TIMEOUT_MS = 2_500;

export async function withCommandSearchTimeout<T>(
  label: string,
  work: Promise<T>,
  fallback: T,
  timeoutMs = COMMAND_SEARCH_SLICE_TIMEOUT_MS,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<T>((resolve) => {
    timer = setTimeout(() => {
      console.warn(`command search ${label}: gave up after ${timeoutMs} ms`);
      resolve(fallback);
    }, timeoutMs);
  });
  try {
    return await Promise.race([
      work.catch((error: unknown) => {
        console.error(
          `command search ${label} failed`,
          error instanceof Error ? error.message : error,
        );
        return fallback;
      }),
      timeout,
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export type SettledSlice<T> = { ok: true; value: T } | { ok: false; value: T };

export async function settleCommandSearchSlice<T>(
  label: string,
  work: Promise<T>,
  fallback: T,
  timeoutMs = COMMAND_SEARCH_SLICE_TIMEOUT_MS,
): Promise<SettledSlice<T>> {
  const value = await withCommandSearchTimeout(label, work, fallback, timeoutMs);
  return { ok: true, value };
}