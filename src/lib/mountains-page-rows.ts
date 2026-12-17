import type { MountainTableRow } from '@/components/mountains/MountainsTable';
import { buildMountainBrowseRows } from '@/lib/mountains-browse';

export function mountainTableRows(
  hikedBy: Map<string, number>,
  mine: Map<string, number>,
): MountainTableRow[] {
  return buildMountainBrowseRows().map((row) => {
    const primaryPeakSlug = row.peakSlugs.length === 1 ? row.peakSlugs[0]! : null;
    let hiked = 0;
    let my = 0;
    for (const slug of row.peakSlugs) {
      hiked = Math.max(hiked, hikedBy.get(slug) ?? 0);
      my = Math.max(my, mine.get(slug) ?? 0);
    }
    return {
      ...row,
      hikedBy: hiked,
      mine: my,
      primaryPeakSlug,
    };
  });
}