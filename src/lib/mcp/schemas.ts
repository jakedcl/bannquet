import { z } from 'zod';
import { MCP_NEARBY_KINDS, MCP_SEARCH_KINDS } from '@/lib/mcp/catalog-slim';

const searchKind = z.enum(MCP_SEARCH_KINDS);
const nearbyKind = z.enum(MCP_NEARBY_KINDS);

export const searchPlacesSchema = z.object({
  query: z.string().trim().min(1).max(80),
  kinds: z.array(searchKind).min(1).optional(),
  state: z.string().trim().length(2).optional(),
  limit: z.number().int().min(1).max(10).optional(),
});

export const findNearbySchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  kinds: z.array(nearbyKind).min(1).optional(),
  radiusMi: z.number().min(1).max(50).optional(),
  limit: z.number().int().min(1).max(10).optional(),
});

export const mountainSection = z.enum([
  'forecast',
  'mountainForecast',
  'alerts',
  'avalanche',
  'snow',
  'stations',
  'discussion',
  'modelAmounts',
  'sky',
  'drought',
]);

export const mountainConditionsSchema = z.object({
  place: z.string().trim().min(1).max(80),
  sections: z.array(mountainSection).min(1).optional(),
});

export const riverGaugeSchema = z
  .object({
    site: z.string().regex(/^\d+$/).optional(),
    query: z.string().trim().min(1).max(80).optional(),
    lat: z.number().min(-90).max(90).optional(),
    lng: z.number().min(-180).max(180).optional(),
  })
  .refine((value) => Boolean(value.site || value.query || (value.lat != null && value.lng != null)), {
    message: 'Provide site, query, or lat and lng.',
  });

export const fishingSpotsSchema = z
  .object({
    water: z.enum(['freshwater', 'saltwater', 'both']).optional(),
    query: z.string().trim().min(1).max(80).optional(),
    id: z.string().trim().min(1).max(120).optional(),
    lat: z.number().min(-90).max(90).optional(),
    lng: z.number().min(-180).max(180).optional(),
    limit: z.number().int().min(1).max(5).optional(),
  })
  .refine((value) => Boolean(value.query || value.id || (value.lat != null && value.lng != null)), {
    message: 'Provide query, id, or lat and lng.',
  });

export const webcamsNearSchema = z
  .object({
    place: z.string().trim().min(1).max(80).optional(),
    lat: z.number().min(-90).max(90).optional(),
    lng: z.number().min(-180).max(180).optional(),
    limit: z.number().int().min(1).max(8).optional(),
  })
  .refine((value) => Boolean(value.place || (value.lat != null && value.lng != null)), {
    message: 'Provide place, or lat and lng.',
  });

export const snowReportsSchema = z
  .object({
    place: z.string().trim().min(1).max(80).optional(),
    lat: z.number().min(-90).max(90).optional(),
    lng: z.number().min(-180).max(180).optional(),
    radiusMi: z.number().min(1).max(50).optional(),
    limit: z.number().int().min(1).max(20).optional(),
  })
  .refine((value) => Boolean(value.place || (value.lat != null && value.lng != null)), {
    message: 'Provide place, or lat and lng.',
  });

export const areaKind = z.enum(['mountains', 'rivers', 'webcams']);
export const areaSort = z.enum(['wind', 'gust', 'cold', 'warm', 'snow', 'elevation', 'flow', 'low', 'name']);

export const areaOverviewSchema = z
  .object({
    area: z.string().trim().min(1).max(80).optional(),
    lat: z.number().min(-90).max(90).optional(),
    lng: z.number().min(-180).max(180).optional(),
    radiusMi: z.number().min(1).max(60).optional(),
    kind: areaKind.optional(),
    sortBy: areaSort.optional(),
    onlySummitStations: z.boolean().optional(),
    limit: z.number().int().min(1).max(20).optional(),
  })
  .refine((value) => Boolean(value.area || (value.lat != null && value.lng != null)), {
    message: 'Provide area, or lat and lng.',
  });

export type SearchPlacesInput = z.infer<typeof searchPlacesSchema>;
export type FindNearbyInput = z.infer<typeof findNearbySchema>;
export type MountainConditionsInput = z.infer<typeof mountainConditionsSchema>;
export type RiverGaugeInput = z.infer<typeof riverGaugeSchema>;
export type FishingSpotsInput = z.infer<typeof fishingSpotsSchema>;
export type WebcamsNearInput = z.infer<typeof webcamsNearSchema>;
export type SnowReportsInput = z.infer<typeof snowReportsSchema>;
export type AreaOverviewInput = z.infer<typeof areaOverviewSchema>;
