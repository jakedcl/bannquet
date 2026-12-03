export type MoreSourcesLinkCheckOptions = {
  skipUrls?: ReadonlySet<string>;
  skipPrefixes?: readonly string[];
  userAgent?: string;
  concurrency?: number;
  fetchFn?: typeof fetch;
};

const DEFAULT_UA = 'Bannquet-Mountain-Weather-Link-Check';

/** Returns failure lines (empty when all checked links look reachable). */
export async function verifyMoreSourceLinks(
  links: readonly string[],
  options: MoreSourcesLinkCheckOptions = {},
): Promise<string[]> {
  const skipUrls = options.skipUrls ?? new Set<string>();
  const skipPrefixes = options.skipPrefixes ?? [];
  const userAgent = options.userAgent ?? DEFAULT_UA;
  const concurrency = Math.max(1, options.concurrency ?? 6);
  const fetchFn = options.fetchFn ?? fetch;

  const failures: string[] = [];
  let i = 0;

  async function worker() {
    while (i < links.length) {
      const idx = i++;
      const href = links[idx];
      if (skipUrls.has(href) || skipPrefixes.some((p) => href.startsWith(p))) continue;
      try {
        const res = await fetchFn(href, {
          method: 'HEAD',
          redirect: 'follow',
          headers: { 'User-Agent': userAgent, Accept: '*/*' },
        });
        if (res.status >= 400) {
          const get = await fetchFn(href, {
            redirect: 'follow',
            headers: { 'User-Agent': userAgent, Accept: '*/*' },
          });
          if (get.status >= 400) failures.push(`${get.status} ${href}`);
        }
      } catch (err) {
        failures.push(`${href}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  return failures;
}