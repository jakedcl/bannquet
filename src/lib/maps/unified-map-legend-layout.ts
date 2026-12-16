import { communityMapLegendSwatch } from '@/lib/maps/community-map-legend';
import type { MapLegendRowBase } from '@/lib/maps/map-legend';
import { fishingLegendCountsFromGis } from '@/lib/maps/layers/fishing-legend-controls';
import {
  FISHING_LEGEND_ROWS,
  fishingLegendRowEntries,
} from '@/lib/maps/layers/fishing-meta';
import type { WeatherControls } from '@/lib/maps/objects/weather-controls';
import type { ExploreFilters } from '@/lib/maps/map-explore';
import type { MapObject } from '@/lib/maps/objects/types';
import type { MapLegendGroupId } from '@/lib/maps/objects/types';
import { unifiedLegendRowSelectionKind } from '@/lib/maps/unified-map-legend';
import {
  UNIFIED_COLLAPSED_ROW_SPECS,
  UNIFIED_COMMUNITY_ROW_ORDER,
  UNIFIED_FISH_ROW_ORDER,
  UNIFIED_HIKE_ROW_ORDER,
  UNIFIED_LEGEND_TOPIC_LABELS,
  UNIFIED_ROUTES_ROW_ID,
  UNIFIED_WEATHER_CONDITION_ROW_ORDER,
  UNIFIED_WEATHER_OVERLAY_ROW_ORDER,
  unifiedCollapsedRowChecked,
  unifiedCollapsedRowCount,
  type UnifiedCollapsedRowSpec,
} from '@/lib/maps/unified-map-legend-rows';

export type UnifiedLegendSubsection = {
  id: string;
  label: string;
  rows: UnifiedLegendRow[];
};

export type UnifiedLegendTopicSection = {
  id: string;
  label: string;
  rows: UnifiedLegendRow[];
  subsections?: UnifiedLegendSubsection[];
};

export type UnifiedLegendRow = MapLegendRowBase & {
  selectionKind: 'checkbox' | 'radio';
  detail?: string;
  hint?: string;
  iconRowId: string;
  /** Member layer ids for multi-color collapsed rows (camping, routes, access, …). */
  iconMemberIds?: readonly string[];
};

function orderedRows(order: readonly string[], byId: Map<string, UnifiedLegendRow>): UnifiedLegendRow[] {
  return order.map((id) => byId.get(id)).filter((row): row is UnifiedLegendRow => row != null);
}

function topicSections(rows: UnifiedLegendRow[]): UnifiedLegendTopicSection[] {
  const byId = new Map(rows.map((row) => [row.id, row]));
  const topics: UnifiedLegendTopicSection[] = [];

  const hike = orderedRows(UNIFIED_HIKE_ROW_ORDER, byId);
  if (hike.length > 0) {
    topics.push({
      id: 'Backcountry',
      label: UNIFIED_LEGEND_TOPIC_LABELS.Backcountry,
      rows: hike,
    });
  }

  const fish = orderedRows(UNIFIED_FISH_ROW_ORDER, byId);
  if (fish.length > 0) {
    topics.push({
      id: 'Fish',
      label: UNIFIED_LEGEND_TOPIC_LABELS.Fish,
      rows: fish,
    });
  }

  const conditions = orderedRows(UNIFIED_WEATHER_CONDITION_ROW_ORDER, byId);
  const overlays = orderedRows(UNIFIED_WEATHER_OVERLAY_ROW_ORDER, byId);
  if (conditions.length > 0 || overlays.length > 0) {
    const subsections: UnifiedLegendSubsection[] = [];
    if (conditions.length > 0) {
      subsections.push({ id: 'weather-conditions', label: 'Conditions / pins', rows: conditions });
    }
    if (overlays.length > 0) {
      subsections.push({ id: 'weather-overlays', label: 'Map Overlays', rows: overlays });
    }
    topics.push({
      id: 'Weather',
      label: UNIFIED_LEGEND_TOPIC_LABELS.Weather,
      rows: [],
      subsections,
    });
  }

  const community = orderedRows(UNIFIED_COMMUNITY_ROW_ORDER, byId);
  if (community.length > 0) {
    topics.push({
      id: 'Community',
      label: UNIFIED_LEGEND_TOPIC_LABELS.Community,
      rows: community,
    });
  }

  return topics;
}

function buildRow(
  spec: UnifiedCollapsedRowSpec,
  input: {
    checked: ReadonlySet<string>;
    weatherControls: WeatherControls;
    weatherLoading: ReadonlySet<string>;
    backcountryCounts: Readonly<Record<string, number>>;
    fishingCounts: Readonly<Record<string, number>>;
    weatherTotalCounts?: Readonly<Record<string, number>>;
    communityTotalCounts?: Readonly<Record<string, number>>;
    fishingRowTotals: Readonly<Record<string, number>>;
    layerHints: Readonly<Record<string, string>>;
  },
): UnifiedLegendRow | null {
  const totals =
    spec.topic === 'Backcountry'
      ? input.backcountryCounts
      : spec.topic === 'Fish'
        ? input.fishingCounts
        : spec.topic === 'Weather'
          ? (input.weatherTotalCounts ?? {})
          : (input.communityTotalCounts ?? {});

  if (spec.id === 'photos') {
    const photos = unifiedCollapsedRowCount(spec, totals);
    if ((photos ?? 0) === 0) return null;
  }

  if (spec.id === 'pins') {
    const pins = unifiedCollapsedRowCount(spec, totals);
    if ((pins ?? 0) === 0) return null;
  }

  if (spec.id === UNIFIED_ROUTES_ROW_ID) {
    const routes = unifiedCollapsedRowCount(spec, totals);
    if ((routes ?? 0) === 0) return null;
  }

  const swatch =
    spec.id === 'photos'
      ? communityMapLegendSwatch('photos')
      : spec.id === 'pins'
        ? communityMapLegendSwatch('pins')
        : spec.swatch ?? { kind: 'dot', color: '#444' };

  const count = unifiedCollapsedRowCount(spec, totals, input.fishingRowTotals);
  const loading = spec.memberIds.some((id) => input.weatherLoading.has(id as MapLegendGroupId));

  const hint = input.layerHints[spec.id] ?? spec.hint;

  return {
    id: spec.id,
    label: spec.label,
    swatch,
    count,
    checked: unifiedCollapsedRowChecked(spec, input.checked, input.weatherControls),
    loading,
    detail: spec.detail,
    hint,
    iconRowId: spec.iconRowId,
    iconMemberIds: spec.memberIds,
    selectionKind: unifiedLegendRowSelectionKind(spec.id),
  };
}

export function buildUnifiedMapLegendLayout(input: {
  checked: ReadonlySet<string>;
  backcountryCounts: Readonly<Record<string, number>>;
  backcountryEnabled: ReadonlySet<MapLegendGroupId>;
  fishingCounts: Readonly<Record<string, number>>;
  weatherObjects: MapObject[];
  weatherControls: WeatherControls;
  weatherLoading: ReadonlySet<string>;
  communityObjects: MapObject[];
  communityFilters: ExploreFilters;
  weatherTotalCounts?: Readonly<Record<string, number>>;
  communityTotalCounts?: Readonly<Record<string, number>>;
  layerHints?: Readonly<Record<string, string>>;
}): { rows: UnifiedLegendRow[]; topics: UnifiedLegendTopicSection[] } {
  const fishingRowTotals = fishingLegendCountsFromGis(input.fishingCounts, {
    river: input.fishingCounts.river ?? 0,
    lake: input.fishingCounts.lake ?? 0,
    stocking: input.fishingCounts.stocking ?? 0,
    parking: input.fishingCounts.parking ?? 0,
    putIns: input.fishingCounts.community_put_in ?? 0,
  });

  const layerHints = { ...input.layerHints };

  const rows: UnifiedLegendRow[] = [];
  for (const spec of UNIFIED_COLLAPSED_ROW_SPECS) {
    const row = buildRow(spec, {
      checked: input.checked,
      weatherControls: input.weatherControls,
      weatherLoading: input.weatherLoading,
      backcountryCounts: input.backcountryCounts,
      fishingCounts: input.fishingCounts,
      weatherTotalCounts: input.weatherTotalCounts,
      communityTotalCounts: input.communityTotalCounts,
      fishingRowTotals,
      layerHints,
    });
    if (row) rows.push(row);
  }

  return { rows, topics: topicSections(rows) };
}

export function defaultUnifiedFishingCatalogChecked(): Set<string> {
  const on = new Set<string>();
  for (const row of FISHING_LEGEND_ROWS) {
    if (!row.defaultOn) continue;
    for (const entry of fishingLegendRowEntries(row.id)) on.add(entry.id);
  }
  return on;
}

export function unifiedLegendTopicHasVisibleRows(topic: UnifiedLegendTopicSection): boolean {
  if (topic.rows.length > 0) return true;
  return (topic.subsections?.some((section) => section.rows.length > 0) ?? false);
}