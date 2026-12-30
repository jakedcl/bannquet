import { buildCoopsTideDetail } from '@/lib/fishing/coops-tide-detail';
import { COOPS_NE_TIDE_CATALOG } from '@/lib/fishing/coops-tide-catalog';
import {
  NY_HARBOR_MET_STATIONS,
  NY_HARBOR_WATER_LEVEL_STATIONS,
} from '@/lib/fishing/coops-ny-harbor';
import { readHarborMet, readHarborWaterLevel } from '@/lib/fishing/coops-ny-harbor-measured';
import { NOT_REPORTED_LABEL } from '@/lib/fishing/coops-ny-harbor-measured';
import type { FishingGisKind, FishingGisProperties } from '@/lib/fishing/fishing-gis-types';
import { outsideFetch } from '@/lib/outside-fetch';
import { USGS_STALE_AFTER_MS } from '@/lib/fishing/readings';

export type EnrichStationPopupInput = {
  kind: FishingGisKind;
  objectId: string;
  lon: number;
  lat: number;
  name?: string;
};

const USER_AGENT = 'Bannquet (admin@bannquet.com)';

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
  lines.push(`Predicted water level at same time: ${predicted ?? '—'} ft ${datum}`);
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

async function enrichTide(objectId: string): Promise<Pick<FishingGisProperties, 'detail' | 'sourceNote'>> {
  const station = COOPS_NE_TIDE_CATALOG.find((row) => row.id === objectId);
  if (!station) {
    return { detail: 'Open NOAA for the latest tide and water temperature.', sourceNote: 'NOAA CO-OPS' };
  }
  try {
    const { detail, sourceNote } = await buildCoopsTideDetail(station, Date.now());
    return { detail, sourceNote };
  } catch {
    return { detail: 'Tide read failed — check NOAA.', sourceNote: 'NOAA CO-OPS' };
  }
}

async function enrichHarborMet(
  objectId: string,
  lat: number,
  lon: number,
): Promise<Pick<FishingGisProperties, 'detail' | 'sourceNote'>> {
  const station = NY_HARBOR_MET_STATIONS.find((row) => row.id === objectId);
  if (!station) {
    return { detail: 'Harbor met read failed — check NOAA.', sourceNote: 'NOAA CO-OPS — measured harbor conditions' };
  }
  try {
    const bundle = await readHarborMet(lat, lon, { now: Date.now() });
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
    return {
      detail: formatMetDetail(windVal, airVal, presVal, at),
      sourceNote: 'NOAA CO-OPS — measured harbor conditions',
    };
  } catch {
    return { detail: 'Harbor met read failed — check NOAA.', sourceNote: 'NOAA CO-OPS — measured harbor conditions' };
  }
}

async function enrichHarborWaterLevel(
  objectId: string,
  lat: number,
  lon: number,
): Promise<Pick<FishingGisProperties, 'detail' | 'sourceNote'>> {
  const station = NY_HARBOR_WATER_LEVEL_STATIONS.find((row) => row.id === objectId);
  const datum = station?.datum ?? 'MLLW';
  try {
    const bundle = await readHarborWaterLevel(lat, lon, { now: Date.now() });
    const observed = bundle.observed != null ? bundle.observed.value.toFixed(2) : null;
    const predicted = bundle.predictedFeet != null ? bundle.predictedFeet.toFixed(2) : null;
    const at = bundle.observed?.at ?? null;
    return {
      detail: formatWaterDetail(observed, predicted, at, datum),
      sourceNote: 'NOAA CO-OPS — measured harbor conditions',
    };
  } catch {
    return { detail: 'Harbor water level read failed — check NOAA.', sourceNote: 'NOAA CO-OPS — measured harbor conditions' };
  }
}

async function enrichUsgsFlow(objectId: string): Promise<Pick<FishingGisProperties, 'detail' | 'sourceNote'>> {
  const url = new URL(`https://api.waterdata.usgs.gov/ogcapi/v0/collections/latest-continuous/items`);
  url.searchParams.set('monitoring_location_id', `USGS-${objectId}`);
  url.searchParams.set('parameter_code', '00060');
  url.searchParams.set('statistic_id', '00011');
  url.searchParams.set('f', 'json');
  url.searchParams.set('limit', '1');
  try {
    const response = await outsideFetch(
      url,
      { headers: { Accept: 'application/json', 'User-Agent': USER_AGENT }, cache: 'no-store' },
      8_000,
    );
    if (!response.ok) throw new Error(String(response.status));
    const body = (await response.json()) as {
      features?: { properties?: { time?: string; value?: string | number; unit_of_measure?: string } }[];
    };
    const props = body.features?.[0]?.properties;
    const time = typeof props?.time === 'string' ? props.time : '';
    const value = props?.value != null ? String(props.value) : '';
    const unit = typeof props?.unit_of_measure === 'string' ? props.unit_of_measure : null;
    const readMs = time ? Date.parse(time) : NaN;
    const stale = !time || !value || !Number.isFinite(readMs) || Date.now() - readMs > USGS_STALE_AFTER_MS;
    if (stale) {
      return {
        detail: 'No current flow reading — USGS may be ice-affected or the gage is offline.',
        sourceNote: 'USGS Water Data — reading missing or stale',
      };
    }
    const flow = unit === 'ft^3/s' ? `${value} cfs` : unit ? `${value} ${unit}` : value;
    return {
      detail: `Flow ${flow} · USGS, read ${time.replace('T', ' ').replace('+00:00', ' UTC')}`,
      sourceNote: `USGS Water Data, read ${time}`,
    };
  } catch {
    return {
      detail: 'Flow read failed — check USGS.',
      sourceNote: 'USGS Water Data',
    };
  }
}

/** Live popup detail for one station pin (map positions are static). */
export async function enrichFishingStationPopup(
  input: EnrichStationPopupInput,
): Promise<Pick<FishingGisProperties, 'detail' | 'sourceNote'>> {
  switch (input.kind) {
    case 'tide_station':
      return enrichTide(input.objectId);
    case 'harbor_met':
      return enrichHarborMet(input.objectId, input.lat, input.lon);
    case 'harbor_water_level':
      return enrichHarborWaterLevel(input.objectId, input.lat, input.lon);
    case 'usgs_flow':
      return enrichUsgsFlow(input.objectId);
    default:
      return { detail: '', sourceNote: '' };
  }
}