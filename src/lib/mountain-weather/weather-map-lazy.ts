import fs from 'node:fs';
import path from 'node:path';
import { allMountainPlaces } from '@/lib/mountain-weather/places';
import { hubGlanceFromBaseline } from '@/lib/mountain-weather/hub-glance';
import { mountainWeatherPath } from '@/lib/mountain-weather/slugs';
import { readNwsAlertsActiveNe } from '@/lib/mountain-weather/readers/nws-alerts-active-ne';
import { readNwsGridBaseline } from '@/lib/mountain-weather/readers/nws-grid-baseline';
import { readIemLsrSnow } from '@/lib/mountain-weather/readers/iem-lsr-snow';
import type { MountainWfo } from '@/lib/mountain-weather/nws-office';
import { fetchSourceBody } from '@/lib/mountain-weather/fetch-source';
import { parseSpcCycleToken } from '@/lib/mountain-weather/readers/spc-convective-outlook';
import {
  AIRNOW_NORTHEAST_BBOX,
  airNowQueryHourRange,
  parseAirNowDataRows,
  type AirNowDataRow,
} from '@/lib/mountain-weather/parse/airnow-data';
import { AIRNOW_AQI_DEF, readAirNowCurrent } from '@/lib/mountain-weather/readers/airnow-aqi';
import { loadMountainConditionsReport } from '@/lib/mountain-weather/measured-conditions';
import { stationLocation } from '@/lib/mountain-weather/station-locations';
import { countyFipsForPlace } from '@/lib/mountain-weather/place-county-fips';
import { readUsdmCountyDrought } from '@/lib/mountain-weather/readers/usdm-county-drought';
import type { MapObject } from '@/lib/maps/objects/types';
import type { WeatherLegendLayerId } from '@/lib/maps/objects/weather';
import nwsPoints from '../../../config/mountain-weather/nws-points.json';

const POOL = 4;
const OFFICES: MountainWfo[] = ['BTV', 'ALY', 'GYX', 'CAR'];

async function mapPool<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await fn(items[index]);
    }
  }
  const workers = Math.min(limit, items.length);
  if (workers === 0) return results;
  await Promise.all(Array.from({ length: workers }, () => worker()));
  return results;
}

export type WeatherMapLazyResult =
  | { layer: WeatherLegendLayerId; objects: MapObject[]; geojson?: GeoJSON.FeatureCollection }
  | { layer: WeatherLegendLayerId; error: string };

function pointObject(
  layerType: string,
  id: string,
  name: string,
  lng: number,
  lat: number,
  link: string,
  source: string,
  status: string,
): MapObject {
  return {
    id,
    type: layerType,
    name,
    locationKind: 'point',
    geometry: { kind: 'point', lng, lat },
    parentPlaceId: null,
    source,
    link,
    status,
    linkOnly: false,
    updatedAt: null,
  };
}

export async function loadWeatherMapLazyLayer(layer: WeatherLegendLayerId): Promise<WeatherMapLazyResult> {
  try {
    switch (layer) {
      case 'alerts': {
        const alerts = await readNwsAlertsActiveNe();
        return {
          layer,
          objects: [],
          geojson: alerts.status === 'ok' && alerts.data ? alerts.data.mapGeoJson : { type: 'FeatureCollection', features: [] },
        };
      }
      case 'forecast': {
        const places = allMountainPlaces();
        const now = new Date();
        const pins = await mapPool(places, POOL, async (place) => {
          const baseline = await readNwsGridBaseline(place);
          const href = mountainWeatherPath(place.state, place.sectionId, place.id);
          const glance = hubGlanceFromBaseline(baseline, { title: place.name, href }, now);
          return pointObject(
            'weather-forecast',
            `forecast:${place.id}`,
            place.name,
            place.lng,
            place.lat,
            href,
            'NWS grid forecast',
            [glance.phrase, glance.high != null ? `H ${glance.high}°` : null, glance.wind].filter(Boolean).join(' · '),
          );
        });
        return { layer, objects: pins };
      }
      case 'observations': {
        const report = await loadMountainConditionsReport();
        const objects: MapObject[] = [];
        for (const station of report.stations) {
          const loc = stationLocation(station.stationId);
          if (!loc) continue;
          const parts = [
            station.temperature != null ? `${Math.round(station.temperature)}°` : null,
            station.windSpeed != null ? `wind ${Math.round(station.windSpeed)}` : null,
            station.ageMinutes != null ? `${station.ageMinutes}m ago` : null,
          ].filter(Boolean);
          objects.push(
            pointObject(
              'weather-observation',
              `obs:${station.stationId}`,
              station.name,
              loc.lon,
              loc.lat,
              `/weather/stations/${encodeURIComponent(station.stationId)}`,
              station.source,
              parts.join(' · ') || 'Live',
            ),
          );
        }
        return { layer, objects };
      }
      case 'lsr-snow': {
        const bundles = await Promise.all(OFFICES.map((office) => readIemLsrSnow(office)));
        const objects: MapObject[] = [];
        for (const bundle of bundles) {
          if (bundle.status !== 'ok' || !bundle.data) continue;
          for (const event of bundle.data) {
            if (event.lat == null || event.lon == null) continue;
            objects.push(
              pointObject(
                'weather-lsr',
                event.id,
                [event.city, event.county, event.state].filter(Boolean).join(', ') || 'Snow report',
                event.lon,
                event.lat,
                `/weather/snow`,
                'IEM LSR',
                event.magnitude != null ? `${event.magnitude} ${event.unit ?? 'in'}` : 'Snow',
              ),
            );
          }
        }
        return { layer, objects };
      }
      case 'air-quality': {
        const key = process.env.AIRNOW_API_KEY?.trim();
        if (!key) {
          return {
            layer,
            error: 'AirNow key not configured; monitors appear as link-only on place pages.',
          };
        }
        const { start, end } = airNowQueryHourRange(2);
        const bbox = [
          AIRNOW_NORTHEAST_BBOX.minLon,
          AIRNOW_NORTHEAST_BBOX.minLat,
          AIRNOW_NORTHEAST_BBOX.maxLon,
          AIRNOW_NORTHEAST_BBOX.maxLat,
        ].join(',');
        const params = new URLSearchParams({
          startDate: start,
          endDate: end,
          parameters: 'PM25,OZONE',
          BBOX: bbox,
          dataType: 'A',
          format: 'application/json',
          verbose: '1',
          monitorType: '0',
          API_KEY: key,
        });
        const fetched = await fetchSourceBody(`${AIRNOW_AQI_DEF.url}?${params.toString()}`);
        if (!fetched.ok) return { layer, error: 'AirNow did not answer.' };
        const rows = parseAirNowDataRows(fetched.text) ?? [];
        const bySite = new Map<string, AirNowDataRow>();
        for (const row of rows) {
          const key = `${row.lat},${row.lon},${row.siteName ?? ''}`;
          const prev = bySite.get(key);
          if (!prev || row.aqi > prev.aqi) bySite.set(key, row);
        }
        const objects = [...bySite.values()].map((row, index) =>
          pointObject(
            'weather-aqi',
            `aqi:${index}:${row.siteName ?? 'site'}`,
            row.siteName ?? 'Air monitor',
            row.lon,
            row.lat,
            'https://www.airnow.gov/',
            'AirNow',
            `${row.parameter} AQI ${row.aqi} (${row.category})`,
          ),
        );
        return { layer, objects };
      }
      case 'drought': {
        const places = allMountainPlaces();
        const fipsSeen = new Set<string>();
        const objects: MapObject[] = [];
        for (const place of places) {
          const fips = countyFipsForPlace(place.id);
          if (!fips || fipsSeen.has(fips)) continue;
          fipsSeen.add(fips);
          const drought = await readUsdmCountyDrought(fips);
          const label =
            drought.status === 'ok' && drought.data?.dominant ? `Drought ${drought.data.dominant}` : 'County drought';
          objects.push(
            pointObject(
              'weather-drought',
              `drought:${fips}`,
              `Drought: ${place.state} county ${fips}`,
              place.lng,
              place.lat,
              'https://droughtmonitor.unl.edu/',
              'U.S. Drought Monitor',
              label,
            ),
          );
        }
        return { layer, objects };
      }
      case 'forecast-zones': {
        const cachePath = path.join(process.cwd(), 'config/mountain-weather/nws-zone-geometry-cache.json');
        let cache: Record<string, GeoJSON.Polygon | GeoJSON.MultiPolygon | null> = {};
        try {
          cache = JSON.parse(fs.readFileSync(cachePath, 'utf8')) as typeof cache;
        } catch {
          return { layer, error: 'Zone geometry cache not available in this environment.' };
        }
        const zoneIds = new Set<string>();
        const points = (nwsPoints as { points: Record<string, { forecastZone?: string }> }).points;
        for (const entry of Object.values(points)) {
          const zone = entry.forecastZone?.split('/').pop();
          if (zone) zoneIds.add(zone);
        }
        const features: GeoJSON.Feature[] = [];
        for (const zoneId of zoneIds) {
          const geometry = cache[zoneId];
          if (!geometry) continue;
          features.push({
            type: 'Feature',
            properties: { zoneId },
            geometry,
          });
        }
        return {
          layer,
          objects: [],
          geojson: { type: 'FeatureCollection', features },
        };
      }
      case 'spc-outlook': {
        const page = await fetchSourceBody('https://www.spc.noaa.gov/products/outlook/day1otlk.html');
        if (!page.ok) return { layer, error: 'SPC outlook page did not load.' };
        const cycle = parseSpcCycleToken(page.text, 'day1');
        if (!cycle) return { layer, error: 'SPC day-1 cycle token not found.' };
        const geoUrl = `https://www.spc.noaa.gov/products/outlook/day1otlk_${cycle}.geojson`;
        const geo = await fetchSourceBody(geoUrl);
        if (!geo.ok) {
          return {
            layer,
            error: 'SPC GeoJSON not available for this cycle; PNG outlook remains on Weather maps hub.',
          };
        }
        const parsed = JSON.parse(geo.text) as GeoJSON.FeatureCollection;
        return { layer, objects: [], geojson: parsed };
      }
      default:
        return { layer, error: `Unknown lazy layer ${layer}` };
    }
  } catch (err) {
    return { layer, error: err instanceof Error ? err.message : 'Layer load failed' };
  }
}

/** Side-list row for AirNow at a place when no key (link-only). */
export async function airNowLinkOnlyNote(lat: number, lon: number): Promise<string | null> {
  const result = await readAirNowCurrent(lat, lon);
  if (result.data) return null;
  return 'AirNow key not configured';
}