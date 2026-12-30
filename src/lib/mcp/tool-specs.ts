import type { z } from 'zod';
import type { McpToolResult } from '@/lib/mcp/result';
import {
  areaOverviewSchema,
  findNearbySchema,
  fishingSpotsSchema,
  mountainConditionsSchema,
  riverGaugeSchema,
  searchPlacesSchema,
  snowReportsSchema,
  webcamsNearSchema,
} from '@/lib/mcp/schemas';
import { getAreaOverview } from '@/lib/mcp/tools/area-overview';
import { findNearby } from '@/lib/mcp/tools/find-nearby';
import { getFishingSpots } from '@/lib/mcp/tools/fishing-spots';
import { getMountainConditions } from '@/lib/mcp/tools/mountain-conditions';
import { getRiverGauge } from '@/lib/mcp/tools/river-gauge';
import { getSnowReports } from '@/lib/mcp/tools/snow-reports';
import { getWebcamsNear } from '@/lib/mcp/tools/webcams-near';
import { searchPlaces } from '@/lib/mcp/tools/search-places';

/** One Bannquet tool as both the MCP server and Ask Bannquet expose it, so the two never drift apart. */
export type BannquetToolSpec<S extends z.ZodType = z.ZodType> = {
  name: string;
  title: string;
  description: string;
  inputSchema: S;
  run: (input: z.infer<S>) => Promise<McpToolResult>;
};

function spec<S extends z.ZodType>(value: BannquetToolSpec<S>): BannquetToolSpec<S> {
  return value;
}

export const BANNQUET_TOOL_SPECS = [
  spec({
    name: 'get_area_overview',
    title: 'Area overview',
    description:
      'Compare or rank many places in ONE call. Use it for any which / list / compare / rank / "all of them" question instead of calling a single-place tool once per place. ' +
      'area: a range (Adirondacks, White Mountains, Green Mountains, Catskills, Presidential Range, Franconia & Pemi...), a state, or a town or place name such as Lake Placid; or lat and lng with radiusMi. ' +
      'kind mountains (default): each mountain with the NWS forecast for this hour at the summit, its best weather station and where it is ("on the summit" or miles from the summit and feet lower), measured temperature, wind, gust and snow depth, plus summitStations (every on-summit station in the area). onlySummitStations: true keeps only those. ' +
      'kind rivers: every river gauge with flow, vsMedian (flow divided by the daily median), and the Calculated flow verdict. kind webcams: cameras in the area. ' +
      'sortBy: wind, gust, cold, warm, snow, elevation (mountains); flow (highest versus median first), low, cold, warm (rivers).',
    inputSchema: areaOverviewSchema,
    run: getAreaOverview,
  }),
  spec({
    name: 'search_places',
    title: 'Search places',
    description:
      'Find Bannquet mountains, peaks, river gauges, freshwater spots, saltwater spots, and webcams by name. Returns ids the other tools accept.',
    inputSchema: searchPlacesSchema,
    run: searchPlaces,
  }),
  spec({
    name: 'find_nearby',
    title: 'Find nearby',
    description: 'List mountains, peaks, gauges, fishing spots, tide stations, and webcams near a latitude and longitude.',
    inputSchema: findNearbySchema,
    run: findNearby,
  }),
  spec({
    name: 'get_mountain_conditions',
    title: 'Mountain conditions',
    description:
      'Everything for ONE mountain or peak: the NWS 7-day forecast periods, mountain forecast, alerts, avalanche, snow, weather stations (each says where it is: on the summit, or miles away and feet lower), forecaster discussion, and National Blend of Models amounts marked as model. For several mountains use get_area_overview instead.',
    inputSchema: mountainConditionsSchema,
    run: getMountainConditions,
  }),
  spec({
    name: 'get_river_gauge',
    title: 'River gauge',
    description:
      'Latest reading for ONE USGS river gauge: flow, gauge height, water temperature, trend, and a Calculated flow verdict (low, normal, or high versus the daily median). Use the verdict for fishing and river questions. If verdict is null, say there is no flow verdict. For every gauge in an area use get_area_overview with kind rivers.',
    inputSchema: riverGaugeSchema,
    run: getRiverGauge,
  }),
  spec({
    name: 'get_fishing_spots',
    title: 'Fishing spots',
    description: 'Freshwater spots and saltwater spots with the nearest tide station and the next tides.',
    inputSchema: fishingSpotsSchema,
    run: getFishingSpots,
  }),
  spec({
    name: 'get_webcams_near',
    title: 'Webcams near',
    description:
      'Webcams at or near a place. A still image URL is returned only when the camera terms allow reuse; otherwise a link.',
    inputSchema: webcamsNearSchema,
    run: getWebcamsNear,
  }),
  spec({
    name: 'get_snow_reports',
    title: 'Snow reports',
    description: 'CoCoRaHS snow reports and storm totals near a place or a latitude and longitude, within radiusMi.',
    inputSchema: snowReportsSchema,
    run: getSnowReports,
  }),
] as const;
