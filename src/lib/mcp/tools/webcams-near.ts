import { webcamCatalog } from '@/lib/catalog/load-webcams.server';
import { resolveMountainPageCatalog, mountainPageCanonicalId } from '@/lib/mountains/mountain-page-catalog';
import { milesBetween } from '@/lib/mountain-weather/geo-miles';
import { WEBCAM_RULES, webcamPosition } from '@/lib/mountain-weather/place-webcams';
import { webcamPagePath } from '@/lib/mountain-weather/webcam-links';
import { webcamsForPlace } from '@/lib/mountain-weather/webcams.server';
import { canonicalPlaceId, RETIRED_PLACE_IDS } from '@/lib/mountain-weather/slugs';
import { bannquetUrl } from '@/lib/mcp/links';
import { envelope, errorResult, okResult, runTool, sourceOf, unknownPlaceResult, type McpToolResult } from '@/lib/mcp/result';
import type { WebcamsNearInput } from '@/lib/mcp/schemas';
import { webcamShareView } from '@/lib/mcp/webcam-sharing';
import { rememberTtl } from '@/lib/ttl-memo';

function stripPrefix(place: string): string {
  return place.replace(/^(mountain|peak):/i, '').trim();
}

export async function getWebcamsNear(input: WebcamsNearInput): Promise<McpToolResult> {
  return runTool(async () => {
    const limit = input.limit ?? 5;
    const cacheKey = `mcp:webcams:${input.place ?? ''}:${input.lat ?? ''}:${input.lng ?? ''}:${limit}`;
    return rememberTtl(cacheKey, 5 * 60 * 1000, async () => {
      const notes: string[] = [];
      let origin: { lat: number; lng: number } | null = null;
      let path = '/weather/webcams';
      const rows: Array<{
        id: string;
        name: string;
        operator: string;
        distanceMi: number;
        terms: string;
        view: 'still' | 'link';
        stillUrl?: string;
        link: string;
        bannquetUrl: string;
        credit: string;
      }> = [];

      if (input.place) {
        const raw = stripPrefix(input.place);
        if (raw in RETIRED_PLACE_IDS) {
          const target = RETIRED_PLACE_IDS[raw]!;
          return errorResult(`${raw} was retired. Try ${target} or search_places.`);
        }
        const catalog = await resolveMountainPageCatalog(canonicalPlaceId(raw));
        if (!catalog) return unknownPlaceResult('mountain or peak');
        const placeId = mountainPageCanonicalId(catalog);
        origin = { lat: catalog.lat, lng: catalog.lng };
        path = `/places/${placeId}`;
        const cams = await webcamsForPlace(placeId);
        for (const cam of cams.slice(0, limit)) {
          const pos = await webcamPosition(cam);
          const miles = pos ? milesBetween(catalog.lat, catalog.lng, pos.lat, pos.lon) : 0;
          const share = webcamShareView(cam);
          rows.push({
            id: cam.id,
            name: cam.name,
            operator: cam.operator,
            distanceMi: Math.round(miles * 10) / 10,
            terms: cam.terms,
            view: share.view,
            ...(share.stillUrl ? { stillUrl: share.stillUrl } : {}),
            link: cam.viewUrl,
            bannquetUrl: bannquetUrl(webcamPagePath(cam.id)),
            credit: cam.stillCredit ?? cam.hostCredit ?? cam.operator,
          });
        }
      } else if (input.lat != null && input.lng != null) {
        origin = { lat: input.lat, lng: input.lng };
        const radiusMi = WEBCAM_RULES.radiusKm / 1.609344;
        const cams = await webcamCatalog();
        const hits = [];
        for (const cam of cams) {
          const pos = await webcamPosition(cam);
          if (!pos) continue;
          const miles = milesBetween(input.lat, input.lng, pos.lat, pos.lon);
          if (miles > radiusMi) continue;
          hits.push({ cam, miles });
        }
        hits.sort((a, b) => a.miles - b.miles);
        for (const hit of hits.slice(0, limit)) {
          const share = webcamShareView(hit.cam);
          rows.push({
            id: hit.cam.id,
            name: hit.cam.name,
            operator: hit.cam.operator,
            distanceMi: Math.round(hit.miles * 10) / 10,
            terms: hit.cam.terms,
            view: share.view,
            ...(share.stillUrl ? { stillUrl: share.stillUrl } : {}),
            link: hit.cam.viewUrl,
            bannquetUrl: bannquetUrl(webcamPagePath(hit.cam.id)),
            credit: hit.cam.stillCredit ?? hit.cam.hostCredit ?? hit.cam.operator,
          });
        }
      }

      if (rows.length === 0) notes.push('No webcams matched this place or point.');
      const structured = envelope({
        path,
        sources: [sourceOf('Bannquet webcam catalog', new Date().toISOString(), 'ok')],
        notes,
        data: { webcams: rows },
      });
      const summary =
        rows.length === 0
          ? `No webcams nearby. ${structured.bannquetUrl}`
          : `${rows.length} webcam${rows.length === 1 ? '' : 's'}: ${rows.map((row) => row.name).join(', ')}. Restricted cameras are links only. ${structured.bannquetUrl}`;
      void origin;
      return okResult(summary, structured);
    });
  });
}
