import { FISHING_REGISTRY_ENTRIES } from '@/lib/maps/registry/entries-fishing';
import { SHARED_MAP_REGISTRY_ENTRIES } from '@/lib/maps/registry/entries-shared';

function fishingRegistryRows() {
  const local = FISHING_REGISTRY_ENTRIES.filter((entry) => entry.maps.fishing != null);
  const ids = new Set(local.map((entry) => entry.id));
  const shared = SHARED_MAP_REGISTRY_ENTRIES.filter(
    (entry) => entry.maps.fishing != null && !ids.has(entry.id),
  );
  return [...local, ...shared].sort((a, b) => a.maps.fishing!.legendOrder - b.maps.fishing!.legendOrder);
}

export type FishingLegendRowId =
  | 'conditions'
  | 'access'
  | 'angler_parking'
  | 'trout'
  | 'stocked'
  | 'rules'
  | 'lakes'
  | 'ocean'
  | 'picks';

export type FishingLegendRow = {
  id: FishingLegendRowId;
  label: string;
  swatchEntryId: string;
  defaultOn: boolean;
};

export type FishingLegendEntry = {
  id: string;
  label: string;
  color: string;
  row: FishingLegendRowId | null;
  variant?: 'depth' | 'line' | 'fill' | 'ring';
};

export const FISHING_MORE_ROW_IDS = new Set(
  fishingRegistryRows()
    .filter((entry) => entry.fishing?.role === 'row' && entry.maps.fishing!.more)
    .map((entry) => entry.id),
);

export const FISHING_LEGEND_ROWS: readonly FishingLegendRow[] = fishingRegistryRows()
  .filter((entry): entry is typeof entry & { fishing: { role: 'row'; swatchEntryId: string } } => entry.fishing?.role === 'row')
  .map((entry) => ({
    id: entry.id as FishingLegendRowId,
    label: entry.label,
    swatchEntryId: entry.fishing.swatchEntryId,
    defaultOn: entry.maps.fishing!.defaultOn,
  }));

export const FISHING_LEGEND_ENTRIES: FishingLegendEntry[] = fishingRegistryRows()
  .filter((entry) => entry.fishing?.role === 'catalog')
  .map((entry) => {
    const meta = entry.fishing!;
    if (meta.role !== 'catalog') throw new Error('unreachable');
    return {
      id: entry.id,
      label: meta.catalogLabel ?? entry.label,
      color: meta.color,
      row: meta.rowId as FishingLegendRowId,
      variant: meta.variant,
    };
  });