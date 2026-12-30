import type { McpServer } from '@modelcontextprotocol/server';
import { findNearby } from '@/lib/mcp/tools/find-nearby';
import { getFishingSpots } from '@/lib/mcp/tools/fishing-spots';
import { getMountainConditions } from '@/lib/mcp/tools/mountain-conditions';
import { getRiverGauge } from '@/lib/mcp/tools/river-gauge';
import { getSnowReports } from '@/lib/mcp/tools/snow-reports';
import { getWebcamsNear } from '@/lib/mcp/tools/webcams-near';
import { searchPlaces } from '@/lib/mcp/tools/search-places';
import {
  findNearbySchema,
  fishingSpotsSchema,
  mountainConditionsSchema,
  riverGaugeSchema,
  searchPlacesSchema,
  snowReportsSchema,
  webcamsNearSchema,
} from '@/lib/mcp/schemas';

export const MCP_TOOL_ANNOTATIONS = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: true,
} as const;

export const MCP_TOOL_NAMES = [
  'search_places',
  'find_nearby',
  'get_mountain_conditions',
  'get_river_gauge',
  'get_fishing_spots',
  'get_webcams_near',
  'get_snow_reports',
] as const;

export function registerBannquetTools(server: McpServer): void {
  server.registerTool(
    'search_places',
    {
      title: 'Search places',
      description:
        'Find Bannquet mountains, peaks, river gauges, freshwater spots, saltwater spots, and webcams by name. Returns ids the other tools accept.',
      inputSchema: searchPlacesSchema,
      annotations: MCP_TOOL_ANNOTATIONS,
    },
    async (input) => searchPlaces(input),
  );

  server.registerTool(
    'find_nearby',
    {
      title: 'Find nearby',
      description:
        'List mountains, peaks, gauges, fishing spots, tide stations, and webcams near a latitude and longitude.',
      inputSchema: findNearbySchema,
      annotations: MCP_TOOL_ANNOTATIONS,
    },
    async (input) => findNearby(input),
  );

  server.registerTool(
    'get_mountain_conditions',
    {
      title: 'Mountain conditions',
      description:
        'Current conditions for a mountain or peak: forecast, mountain forecast, alerts, avalanche, snow, nearby stations, forecaster discussion, and National Blend of Models amounts marked as model.',
      inputSchema: mountainConditionsSchema,
      annotations: MCP_TOOL_ANNOTATIONS,
    },
    async (input) => getMountainConditions(input),
  );

  server.registerTool(
    'get_river_gauge',
    {
      title: 'River gauge',
      description: 'Latest USGS river gauge reading: flow, gauge height, water temperature, trend, and a Calculated verdict.',
      inputSchema: riverGaugeSchema,
      annotations: MCP_TOOL_ANNOTATIONS,
    },
    async (input) => getRiverGauge(input),
  );

  server.registerTool(
    'get_fishing_spots',
    {
      title: 'Fishing spots',
      description: 'Freshwater spots and saltwater spots with the nearest tide station and the next tides.',
      inputSchema: fishingSpotsSchema,
      annotations: MCP_TOOL_ANNOTATIONS,
    },
    async (input) => getFishingSpots(input),
  );

  server.registerTool(
    'get_webcams_near',
    {
      title: 'Webcams near',
      description:
        'Webcams at or near a place. A still image URL is returned only when the camera terms allow reuse; otherwise a link.',
      inputSchema: webcamsNearSchema,
      annotations: MCP_TOOL_ANNOTATIONS,
    },
    async (input) => getWebcamsNear(input),
  );

  server.registerTool(
    'get_snow_reports',
    {
      title: 'Snow reports',
      description: 'CoCoRaHS snow reports and storm totals near a place or a latitude and longitude.',
      inputSchema: snowReportsSchema,
      annotations: MCP_TOOL_ANNOTATIONS,
    },
    async (input) => getSnowReports(input),
  );
}
