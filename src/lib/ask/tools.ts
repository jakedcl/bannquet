import { tool, type ToolSet } from 'ai';
import { ASK_MAX_TOOL_CALLS } from '@/lib/ask/config';
import type { McpToolResult } from '@/lib/mcp/result';
import {
  findNearbySchema,
  fishingSpotsSchema,
  mountainConditionsSchema,
  riverGaugeSchema,
  searchPlacesSchema,
  snowReportsSchema,
  webcamsNearSchema,
} from '@/lib/mcp/schemas';
import { findNearby } from '@/lib/mcp/tools/find-nearby';
import { getFishingSpots } from '@/lib/mcp/tools/fishing-spots';
import { getMountainConditions } from '@/lib/mcp/tools/mountain-conditions';
import { getRiverGauge } from '@/lib/mcp/tools/river-gauge';
import { getSnowReports } from '@/lib/mcp/tools/snow-reports';
import { getWebcamsNear } from '@/lib/mcp/tools/webcams-near';
import { searchPlaces } from '@/lib/mcp/tools/search-places';

function toolPayload(result: McpToolResult) {
  return {
    summary: result.content[0]?.text ?? '',
    isError: result.isError ?? false,
    ...result.structuredContent,
  };
}

export function createAskTools(): ToolSet {
  let calls = 0;

  async function run(fn: () => Promise<McpToolResult>) {
    calls += 1;
    if (calls > ASK_MAX_TOOL_CALLS) {
      return {
        summary: 'Tool call limit reached for this answer.',
        isError: true,
        sources: [],
        notes: ['Tool call limit reached for this answer.'],
        data: {},
      };
    }
    return toolPayload(await fn());
  }

  return {
    search_places: tool({
      description:
        'Find Bannquet mountains, peaks, river gauges, freshwater spots, saltwater spots, and webcams by name. Returns ids the other tools accept.',
      inputSchema: searchPlacesSchema,
      execute: async (input) => run(() => searchPlaces(input)),
    }),
    find_nearby: tool({
      description:
        'List mountains, peaks, gauges, fishing spots, tide stations, and webcams near a latitude and longitude.',
      inputSchema: findNearbySchema,
      execute: async (input) => run(() => findNearby(input)),
    }),
    get_mountain_conditions: tool({
      description:
        'Current conditions for a mountain or peak: the full NWS 7-day forecast periods, mountain forecast, alerts, avalanche, snow, nearby stations, forecaster discussion, and National Blend of Models amounts marked as model.',
      inputSchema: mountainConditionsSchema,
      execute: async (input) => run(() => getMountainConditions(input)),
    }),
    get_river_gauge: tool({
      description:
        'Latest USGS river gauge reading: flow, gauge height, water temperature, trend, and a Calculated flow verdict (low, normal, or high versus the daily median). Use the verdict for fishing and river questions. If verdict is null, say there is no flow verdict.',
      inputSchema: riverGaugeSchema,
      execute: async (input) => run(() => getRiverGauge(input)),
    }),
    get_fishing_spots: tool({
      description: 'Freshwater spots and saltwater spots with the nearest tide station and the next tides.',
      inputSchema: fishingSpotsSchema,
      execute: async (input) => run(() => getFishingSpots(input)),
    }),
    get_webcams_near: tool({
      description:
        'Webcams at or near a place. A still image URL is returned only when the camera terms allow reuse; otherwise a link.',
      inputSchema: webcamsNearSchema,
      execute: async (input) => run(() => getWebcamsNear(input)),
    }),
    get_snow_reports: tool({
      description: 'CoCoRaHS snow reports and storm totals near a place or a latitude and longitude.',
      inputSchema: snowReportsSchema,
      execute: async (input) => run(() => getSnowReports(input)),
    }),
  };
}
