import { MOUNTAIN_STATES } from '@/lib/mountain-weather/places';
import { hubGlanceFromBaseline, type HubGlance } from '@/lib/mountain-weather/hub-glance';
import { mountainWeatherPath } from '@/lib/mountain-weather/slugs';
import { readNwsGridBaseline } from '@/lib/mountain-weather/readers/nws-grid-baseline';
import { readNwsStationLatest } from '@/lib/mountain-weather/readers/nws-station';
import { conditionsStations, type StationTag } from '@/lib/mountain-weather/conditions-stations';
import {
  stationHasPlaceholderName,
  stationMeasuredScalars,
  stationObservationStale,
} from '@/lib/mountain-weather/station-scalars';
import type { MountainStateCode } from '@/lib/mountain-weather/slugs';

const POOL = 4;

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

/** One live reading from one weather station, named for where the station is. */
export type MeasuredStation = {
  stationId: string;
  name: string;
  tag: StationTag;
  state: string;
  elevationFt: number | null;
  observedAt: string | null;
  ageMinutes: number | null;
  temperature: number;
  windChill: number;
  windSpeed: number;
  windGust: number | null;
};

export type MountainConditionsReport = {
  success: boolean;
  partial?: boolean;
  stations: MeasuredStation[];
  /** Names of stations that did not report, so the page can say which. */
  missing: string[];
  glances: HubGlance[];
  error?: string;
  attempted: number;
  succeeded: number;
  failed: number;
};

export async function loadMountainConditionsReport(now = new Date()): Promise<MountainConditionsReport> {
  const jobs = MOUNTAIN_STATES.flatMap((state) =>
    state.sections.flatMap((section) =>
      section.places.map((place) => ({
        stateCode: state.code as MountainStateCode,
        sectionId: section.id,
        place,
      })),
    ),
  );

  const wanted = conditionsStations();
  const readings = await mapPool(wanted, POOL, async (station) => [station, await readNwsStationLatest(station.stationId)] as const);
  const glances = await mapPool(jobs, POOL, async (job) => {
    const baseline = await readNwsGridBaseline(job.place);
    const href = mountainWeatherPath(job.stateCode, job.sectionId, job.place.id);
    return hubGlanceFromBaseline(baseline, { title: job.place.name, href }, now);
  });

  const missing: string[] = [];
  const failures: string[] = [];
  const stations: MeasuredStation[] = [];

  for (const [station, result] of readings) {
    const skip = (why: string) => {
      missing.push(station.name);
      failures.push(`${station.name}: ${why}`);
    };
    if (result.status !== 'ok' || !result.data) {
      skip(result.error ?? 'no station data');
      continue;
    }
    if (stationHasPlaceholderName(result.data)) {
      skip('placeholder station');
      continue;
    }
    const scalars = stationMeasuredScalars(result.data);
    if (stationObservationStale(scalars.observedAt)) {
      skip('stale observation');
      continue;
    }
    if (scalars.tempF === null) {
      skip('missing temperature');
      continue;
    }
    const temp = scalars.tempF;
    stations.push({
      stationId: station.stationId,
      name: station.name,
      tag: station.tag,
      state: station.state,
      elevationFt: station.elevationFt,
      observedAt: scalars.observedAt,
      ageMinutes: scalars.ageMinutes,
      temperature: temp,
      windChill: scalars.windChillF ?? temp,
      windSpeed: scalars.windMph ?? 0,
      windGust: scalars.gustMph,
    });
  }

  if (stations.length === 0) {
    const forecastsOk = glances.some((g) => g.phrase !== 'Forecast unavailable');
    return {
      success: false,
      partial: forecastsOk,
      stations: [],
      missing,
      glances,
      error: failures[0] ?? 'No measured station results',
      attempted: wanted.length,
      succeeded: 0,
      failed: failures.length,
    };
  }

  return {
    success: true,
    stations,
    missing,
    glances,
    attempted: wanted.length,
    succeeded: stations.length,
    failed: failures.length,
  };
}
