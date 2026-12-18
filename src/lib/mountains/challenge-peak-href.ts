import { pairedPlaceIdFromFiles } from '@/lib/catalog/import/mountains-from-files';
import { placeHref } from '@/lib/mountain-weather/slugs';

/** Canonical mountain page at `/places/...` (curated place id or list-only peak slug). */
export function challengePeakHref(peakSlug: string): string {
  const place = pairedPlaceIdFromFiles(peakSlug);
  return placeHref(place ?? peakSlug);
}