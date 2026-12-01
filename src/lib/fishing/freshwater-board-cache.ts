import {
  isFullFreshwaterRow,
  shouldSlimRows,
  slimFreshwaterRow,
  type FreshwaterSummaryWireRow,
} from '@/lib/fishing/freshwater-board-query';
import type { FreshwaterLayout, FreshwaterRow } from '@/lib/fishing/freshwater-rows';

/** Next data cache rejects multi-megabyte entries; keep summary slices wire-sized. */
export function rowsForBoardCache(
  layout: FreshwaterLayout,
  rows: FreshwaterRow[],
): FreshwaterRow[] | FreshwaterSummaryWireRow[] {
  if (!shouldSlimRows(layout)) return rows;
  return rows.map((row) => slimFreshwaterRow(row));
}

export function rowsAfterPagination(
  layout: FreshwaterLayout,
  page: (FreshwaterRow | FreshwaterSummaryWireRow)[],
): FreshwaterRow[] | FreshwaterSummaryWireRow[] {
  if (!shouldSlimRows(layout)) return page;
  return page.map((row) => (isFullFreshwaterRow(row) ? slimFreshwaterRow(row) : row));
}