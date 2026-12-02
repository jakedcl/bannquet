import { emptyFishingGisLoad, pushFishingGisFeature } from '@/lib/fishing/fishing-load-result';
import type { FishingGisLoadResult, FishingGisProperties } from '@/lib/fishing/fishing-gis-types';
import { readHarborMet, readHarborWaterLevel } from '@/lib/fishing/coops-ny-harbor-measured';
import {
  fishingNyHarborActiveForBbox,
  harborStationHref,
  NY_HARBOR_MET_STATIONS,
  NY_HARBOR_WATER_LEVEL_STATIONS,
} from '@/lib/fishing/coops-ny-harbor';
import { NOT_REPORTED_LABEL } from '@/lib/fishing/coops-ny-harbor-measured';

export type NyHarborLoadOptions = { bbox: string; zoom: number };

function formatMetDetail(
  wind: string | null,
  air: string | null,
  pressure: string | null,
  at: string | null,
): string {
  const lines: string[] = [];
  lines.push(`Wind (measured): ${wind ?? '—'}`);
  lines.push(`Air temp (measured): ${air ?? '—'}`);
  lines.push(`Barometric pressure (measured): ${pressure ?? '—'}`);
  if (at) lines.push(`Observation time: ${at}`);
  return lines.join(' · ');
}

function formatWaterDetail(
  observed: string | null,
  predicted: string | null,
  at: string | null,
  datum: string,
): string {
  const lines: string[] = [];
  lines.push(`Observed water level (measured): ${observed ?? '—'} ft ${datum}`);
  lines.push(`Predicted water level at same time (forecast): ${predicted ?? '—'} ft ${datum}`);
  if (observed && predicted) {
    const obs = Number(observed);
    const pred = Number(predicted);
    if (Number.isFinite(obs) && Number.isFinite(pred)) {
      const delta = obs - pred;
      const sign = delta >= 0 ? '+' : '';
      lines.push(`Observed minus predicted: ${sign}${delta.toFixed(2)} ft`);
    }
  }
  if (at) lines.push(`Observation time: ${at}`);
  return lines.join(' · ');
}

function baseProperties(
  kind: 'harbor_met' | 'harbor_water_level',
  name: string,
  id: string,
  detail: string,
  lon: number,
  lat: number,
): GeoJSON.Feature<GeoJSON.Point, FishingGisProperties> {
  return {
    type: 'Feature',
    id: `${kind}-${id}`,
    geometry: { type: 'Point', coordinates: [lon, lat] },
    properties: {
      kind,
      name,
      source: 'coops-harbor',
      href: harborStationHref(id),
      objectId: id,
      detail,
      sourceNote: 'NOAA CO-OPS — measured harbor conditions',
      state: id === '8530973' || id === '8531680' ? 'NJ' : 'NY',
    },
  };
}

export async function loadCoopsNyHarborFishing(options: NyHarborLoadOptions): Promise<FishingGisLoadResult> {
  if (!fishingNyHarborActiveForBbox(options.bbox)) return emptyFishingGisLoad();

  const result = emptyFishingGisLoad();
  const deps = { now: Date.now() };

  const metReads = await Promise.all(
    NY_HARBOR_MET_STATIONS.map(async (station) => {
      try {
        const bundle = await readHarborMet(station.lat, station.lon, deps);
        const windVal = bundle.wind.notReported
          ? NOT_REPORTED_LABEL
          : bundle.wind.reading?.text ?? '—';
        const airVal = bundle.airTemperature.notReported
          ? NOT_REPORTED_LABEL
          : bundle.airTemperature.reading != null
            ? `${bundle.airTemperature.reading.value.toFixed(1)} °F`
            : '—';
        const presVal = bundle.barometricPressure.notReported
          ? NOT_REPORTED_LABEL
          : bundle.barometricPressure.reading != null
            ? `${bundle.barometricPressure.reading.value.toFixed(1)} mb`
            : '—';
        const at =
          bundle.wind.reading?.at
          ?? bundle.airTemperature.reading?.at
          ?? bundle.barometricPressure.reading?.at
          ?? null;
        const detail = formatMetDetail(windVal, airVal, presVal, at);
        return baseProperties('harbor_met', station.name, station.id, detail, station.lon, station.lat);
      } catch {
        return baseProperties(
          'harbor_met',
          station.name,
          station.id,
          'Harbor met read failed — check NOAA.',
          station.lon,
          station.lat,
        );
      }
    }),
  );

  const wlReads = await Promise.all(
    NY_HARBOR_WATER_LEVEL_STATIONS.map(async (station) => {
      try {
        const bundle = await readHarborWaterLevel(station.lat, station.lon, deps);
        const observed = bundle.observed != null ? bundle.observed.value.toFixed(2) : null;
        const predicted = bundle.predictedFeet != null ? bundle.predictedFeet.toFixed(2) : null;
        const detail = formatWaterDetail(observed, predicted, bundle.observed?.at ?? null, bundle.datum);
        return baseProperties('harbor_water_level', station.name, station.id, detail, station.lon, station.lat);
      } catch {
        return baseProperties(
          'harbor_water_level',
          station.name,
          station.id,
          'Water level read failed — check NOAA.',
          station.lon,
          station.lat,
        );
      }
    }),
  );

  for (const row of [...metReads, ...wlReads]) {
    pushFishingGisFeature(result, row);
    const kind = row.properties?.kind;
    if (kind) result.counts[kind] = (result.counts[kind] ?? 0) + 1;
  }

  return result;
}