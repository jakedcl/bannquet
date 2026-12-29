export const BANNQUET_ORIGIN = 'https://www.bannquet.com';

/** Absolute Bannquet URL. Paths already absolute are returned unchanged. */
export function bannquetUrl(path: string): string {
  const trimmed = path.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const withSlash = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${BANNQUET_ORIGIN}${withSlash}`;
}
