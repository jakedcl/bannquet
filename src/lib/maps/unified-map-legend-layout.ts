import { communityMapLegendSwatch } from '@/lib/maps/community-map-legend';
import type { MapLegendRowBase } from '@/lib/maps/map-legend';
import { MAP_LAYER_GROUPS } from '@/lib/maps/registry';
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
  UNIFIED_LEGEND_MORE_ROW_IDS,
  unifiedCollapsedRowChecked,
  unifiedCollapsedRowCount,
  UNIFIED_FORECAST_TEMP_BG_ID,
  UNIFIED_ROUTES_ROW_ID,
  UNIFIED_SATELLITE_BG_ID,
  type UnifiedCollapsedRowSpec,
} from '@/lib/maps/unified-map-legend-rows';

export type UnifiedLegendTopicSection = {
  id: string;
  label: string;
  rows: UnifiedLegendRow[];
  /** Static label before background picture radios on the weather topic. */
  backgroundPicturesLabel?: string;
};

export type UnifiedLegendRow = MapLegendRowBase & {
  selectionKind: 'checkbox' | 'radio';
  detail?: string;
  hint?: string;
  iconRowId: string;
};

const WEATHER_BACKGROUND_ROW_IDS = new Set([
  'imagery:radar',
  UNIFIED_SATELLITE_BG_ID,
  'imagery:goes-lightning',
  'imagery:rain-24h',
  'imagery:nohrsc',
  UNIFIED_FORECAST_TEMP_BG_ID,
  'imagery:smoke',
]);

function topicSections(rows: UnifiedLegendRow[]): UnifiedLegendTopicSection[] {
  const primaryRows = rows.filter((row) => !UNIFIED_LEGEND_MORE_ROW_IDS.has(row.id));
  const byId = new Map(primaryRows.map((row) => [row.id, row]));
  const topics: UnifiedLegendTopicSection[] = [];
  for (const group of MAP_LAYER_GROUPS) {
    const inTopic = UNIFIED_COLLAPSED_ROW_SPECS.filter(
      (spec) => spec.topic === group && !UNIFIED_LEGEND_MORE_ROW_IDS.has(spec.id),
    )
      .map((spec) => byId.get(spec.id))
      .filter((row): row is UnifiedLegendRow => row != null);
    if (inTopic.length === 0) continue;
    const section: UnifiedLegendTopicSection = { id: group, label: group, rows: inTopic };
    if (group === 'Weather' && inTopic.some((row) => WEATHER_BACKGROUND_ROW_IDS.has(row.id))) {
      section.backgroundPicturesLabel = 'Background pictures';
    }
    topics.push(section);
  }
  return topics;
}

function moreLegendRows(rows: UnifiedLegendRow[]): UnifiedLegendRow[] {
  const byId = new Map(rows.map((row) => [row.id, row]));
  return UNIFIED_COLLAPSED_ROW_SPECS.filter((spec) => UNIFIED_LEGEND_MORE_ROW_IDS.has(spec.id))
    .map((spec) => byId.get(spec.id))
    .filter((row): row is UnifiedLegendRow => row != null);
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

  if (spec.id === UNIFIED_ROUTES_ROW_ID) {
    const routes = unifiedCollapsedRowCount(spec, totals);
    if ((routes ?? 0) === 0) return null;
  }

  const swatch =
    spec.id === 'photos'
      ? communityMapLegendSwatch('photos')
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
}): { rows: UnifiedLegendRow[]; topics: UnifiedLegendTopicSection[]; moreRows: UnifiedLegendRow[] } {
  const fishingRowTotals = fishingLegendCountsFromGis(input.fishingCounts, {
    river: input.fishingCounts.river ?? 0,
    lake: input.fishingCounts.lake ?? 0,
    stocking: input.fishingCounts.stocking ?? 0,
    parking: input.fishingCounts.parking ?? 0,
    putIns: input.fishingCounts.community_put_in ?? 0,
  });

  const layerHints = { ...input.layerHints };
  if (input.weatherLoading.has('spc-outlook') || layerHints['spc-outlook']) {
    // preserve static hint unless we have a live error
  }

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

  return { rows, topics: topicSections(rows), moreRows: moreLegendRows(rows) };
}

export function defaultUnifiedFishingCatalogChecked(): Set<string> {
  const on = new Set<string>();
  for (const row of FISHING_LEGEND_ROWS) {
    if (!row.defaultOn) continue;
    for (const entry of fishingLegendRowEntries(row.id)) on.add(entry.id);
  }
  return on;
}