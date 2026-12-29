import { webcamCatalog } from '@/lib/catalog/load-webcams.server';
import { nearestWeatherStationFromDirectory } from '@/lib/catalog/nearest-weather-directory';
import { milesBetween } from '@/lib/mountain-weather/geo-miles';
import { webcamPosition } from '@/lib/mountain-weather/place-webcams';
import { webcamPagePath } from '@/lib/mountain-weather/webcam-links';
import { bannquetUrl } from '@/lib/mcp/links';
import {
  isNearbyKind,
  loadSlimCatalog,
  MCP_NEARBY_KINDS,
  type McpNearbyKind,
} from '@/lib/mcp/catalog-slim';
import { envelope, okResult, runTool, sourceOf, type McpToolResult } from '@/lib/mcp/result';
import type { FindNearbyInput } from '@/lib/mcp/schemas';
import { rememberTtl } from '@/lib/ttl-memo';

const NORTHEAST = { minLat: 38.5, maxLat: 47.6, minLng: -80.2, maxLng: -66.7 };

function inNortheast(lat: number, lng: number): boolean {
  return lat >= NORTHEAST.minLat && lat <= NORTHEAST.maxLat && lng >= NORTHEAST.minLng && lng <= NORTHEAST.maxLng;
}

function tenth(miles: number): number {
  return Math.round(miles * 10) / 10;
}

export async function findNearby(input: FindNearbyInput): Promise<McpToolResult> {
  return runTool(async () => {
    const kinds = (input.kinds ?? [...MCP_NEARBY_KINDS]).filter(isNearbyKind);
    const radiusMi = input.radiusMi ?? 15;
    const limit = input.limit ?? 3;
    const cacheKey = `mcp:nearby:${input.lat.toFixed(4)}:${input.lng.toFixed(4)}:${kinds.join(',')}:${radiusMi}:${limit}`;
    return rememberTtl(cacheKey, 5 * 60 * 1000, async () => {
      const notes: string[] = [];
      if (!inNortheast(input.lat, input.lng)) {
        notes.push('That point is outside the Northeast area Bannquet covers.');
        const structured = envelope({
          path: '/map',
          sources: [sourceOf('Bannquet catalog', new Date().toISOString(), 'ok')],
          notes,
          data: { nearby: Object.fromEntries(kinds.map((kind) => [kind, []])) },
        });
        return okResult('That point is outside the Northeast. No nearby Bannquet places.', structured);
      }

      const nearby: Record<string, Array<{ id: string; kind: string; name: string; miles: number; lat: number; lng: number; bannquetUrl: string }>> = {};
      for (const kind of kinds) nearby[kind] = [];

      const catalogKinds = kinds.filter((kind) => kind !== 'webcam');
      if (catalogKinds.length > 0) {
        const slim = await loadSlimCatalog();
        for (const kind of catalogKinds) {
          const hits = slim
            .filter((row) => row.kind === kind && row.lat != null && row.lng != null)
            .map((row) => ({
              row,
              miles: milesBetween(input.lat, input.lng, row.lat!, row.lng!),
            }))
            .filter((hit) => hit.miles <= radiusMi)
            .sort((a, b) => a.miles - b.miles)
            .slice(0, limit)
            .map((hit) => ({
              id: hit.row.id,
              kind: hit.row.kind,
              name: hit.row.name,
              miles: tenth(hit.miles),
              lat: hit.row.lat!,
              lng: hit.row.lng!,
              bannquetUrl: bannquetUrl(hit.row.href),
            }));
          nearby[kind] = hits;
        }
      }

      if (kinds.includes('webcam')) {
        const cams = await webcamCatalog();
        const hits: (typeof nearby)['webcam'] = [];
        for (const cam of cams) {
          const pos = await webcamPosition(cam);
          if (!pos) continue;
          const miles = milesBetween(input.lat, input.lng, pos.lat, pos.lon);
          if (miles > radiusMi) continue;
          hits.push({
            id: cam.id,
            kind: 'webcam',
            name: cam.name,
            miles: tenth(miles),
            lat: pos.lat,
            lng: pos.lon,
            bannquetUrl: bannquetUrl(webcamPagePath(cam.id)),
          });
        }
        nearby.webcam = hits.sort((a, b) => a.miles - b.miles).slice(0, limit);
      }

      try {
        const station = await nearestWeatherStationFromDirectory(input.lat, input.lng);
        if (station) notes.push(`${station.name} is the nearest weather station, ${station.miles} mi away.`);
      } catch {
        notes.push('Nearest weather station is unavailable.');
      }

      const count = Object.values(nearby).reduce((sum, rows) => sum + rows.length, 0);
      const structured = envelope({
        path: '/map',
        sources: [sourceOf('Bannquet catalog', new Date().toISOString(), 'ok')],
        notes,
        data: { nearby },
      });
      const summary =
        count === 0
          ? `No Bannquet places within ${radiusMi} mi of ${input.lat.toFixed(3)}, ${input.lng.toFixed(3)}.`
          : `${count} nearby Bannquet place${count === 1 ? '' : 's'} within ${radiusMi} mi. ${structured.bannquetUrl}`;
      return okResult(summary, structured);
    });
  });
}

export type { McpNearbyKind };
