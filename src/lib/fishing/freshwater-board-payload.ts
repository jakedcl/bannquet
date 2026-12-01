import { wireRowToFreshwaterRow, type FreshwaterSummaryWireRow } from '@/lib/fishing/freshwater-board-query';
import type { FreshwaterLayout, FreshwaterRow } from '@/lib/fishing/freshwater-rows';
import type { OutboundLink } from '@/lib/fishing/freshwater-states';

export type FreshwaterBoardPayload = {
  layout: FreshwaterLayout;
  rows: FreshwaterRow[] | FreshwaterSummaryWireRow[];
  total: number;
  offset: number;
  limit: number;
  kinds: string[];
  sourceLinks: OutboundLink[];
  emptyLinks: OutboundLink[];
  trout: { title: string; detail: string; checked: string; source: string } | null;
  stockingNote: string | null;
  stockingTruncated: boolean;
  problems: string[];
  parkingError: string | null;
  parkingTruncated: boolean;
};

export function hydrateWireRows(rows: FreshwaterRow[] | FreshwaterSummaryWireRow[]): FreshwaterRow[] {
  if (rows.length === 0) return [];
  if ('flow' in rows[0]!) return rows as FreshwaterRow[];
  return (rows as FreshwaterSummaryWireRow[]).map(wireRowToFreshwaterRow);
}