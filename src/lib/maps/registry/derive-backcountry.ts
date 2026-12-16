import { BACKCOUNTRY_REGISTRY_ENTRIES } from '@/lib/maps/registry/entries-backcountry';
import { SHARED_MAP_REGISTRY_ENTRIES } from '@/lib/maps/registry/entries-shared';
import type { BackcountryKind } from '@/lib/backcountry/types';

export type BackcountryLegendEntryId =
  | Exclude<BackcountryKind, 'trail' | 'at_trail'>
  | 'trails'
  | 'challenge_peaks'
  | 'public_land'
  | 'park_boundary';

export type BackcountryLegendEntry = {
  id: BackcountryLegendEntryId;
  label: string;
  color: string;
  variant?: 'line' | 'dot' | 'fill';
};

export type BackcountryLegendGroupId = 'trails' | 'land' | 'sites';

function backcountryRegistryRows() {
  const shared = SHARED_MAP_REGISTRY_ENTRIES.filter(
    (entry) => entry.maps.backcountry != null && entry.backcountry != null,
  );
  const ids = new Set(BACKCOUNTRY_REGISTRY_ENTRIES.map((entry) => entry.id));
  const merged = [
    ...BACKCOUNTRY_REGISTRY_ENTRIES.filter((entry) => entry.maps.backcountry != null),
    ...shared.filter((entry) => !ids.has(entry.id)),
  ];
  return merged.sort((a, b) => a.maps.backcountry!.legendOrder - b.maps.backcountry!.legendOrder);
}

export const BACKCOUNTRY_MORE_LEGEND_ENTRY_IDS = new Set(
  backcountryRegistryRows().filter((entry) => entry.maps.backcountry!.more).map((entry) => entry.id),
);

export const BACKCOUNTRY_LEGEND_ENTRIES: BackcountryLegendEntry[] = backcountryRegistryRows()
  .filter((entry) => entry.backcountry != null)
  .map((entry) => ({
    id: entry.id as BackcountryLegendEntryId,
    label: entry.label,
    color: entry.backcountry!.color,
    variant: entry.backcountry!.variant,
  }));

export const BACKCOUNTRY_LEGEND_GROUPS: {
  id: BackcountryLegendGroupId;
  label: string;
  defaultOn: boolean;
  entryIds: BackcountryLegendEntryId[];
}[] = [
  {
    id: 'trails',
    label: 'Trails',
    defaultOn: false,
    entryIds: registryIdsInUiGroup('trails'),
  },
  {
    id: 'land',
    label: 'Public land',
    defaultOn: true,
    entryIds: registryIdsInUiGroup('land'),
  },
  {
    id: 'sites',
    label: 'Sites',
    defaultOn: true,
    entryIds: registryIdsInUiGroup('sites'),
  },
];

function registryIdsInUiGroup(group: BackcountryLegendGroupId): BackcountryLegendEntryId[] {
  return backcountryRegistryRows()
    .filter((entry) => entry.backcountry?.uiGroup === group)
    .map((entry) => entry.id as BackcountryLegendEntryId);
}