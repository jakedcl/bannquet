import { unstable_cache } from 'next/cache';
import {
  fetchCoopsPredictionsNear,
  fetchCoopsScalar,
  fetchCoopsWaterLevelObserved,
  fetchCoopsWind,
  type CoopsFetchDeps,
  type CoopsScalarReading,
  type CoopsWindReading,
} from '@/lib/fishing/coops-datagetter';
import {
  harborMeasuredRelevant,
  milesAwayLabel,
  nearestHarborMetStation,
  nearestHarborWaterLevelStation,
  type NyHarborMetProduct,
  type NyHarborMetStation,
  type NyHarborWaterLevelStation,
} from '@/lib/fishing/coops-ny-harbor';

export const NOT_REPORTED_LABEL = 'Not reported by this station';

export type HarborMetMetric<T> = {
  reported: boolean;
  notReported: boolean;
  reading: T | null;
};

export type HarborMetBundle = {
  relevant: boolean;
  station: NyHarborMetStation;
  stationId: string;
  stationName: string;
  milesAway: number | null;
  wind: HarborMetMetric<CoopsWindReading>;
  airTemperature: HarborMetMetric<CoopsScalarReading>;
  barometricPressure: HarborMetMetric<CoopsScalarReading>;
};

export type HarborWaterLevelBundle = {
  relevant: boolean;
  station: NyHarborWaterLevelStation;
  stationId: string;
  stationName: string;
  milesAway: number | null;
  observed: CoopsScalarReading | null;
  predictedFeet: number | null;
  datum: string;
};

async function readHarborMet(lat: number, lon: number, deps: CoopsFetchDeps = {}): Promise<HarborMetBundle> {
  const relevant = harborMeasuredRelevant(lat, lon);
  const station = nearestHarborMetStation(lat, lon);
  const milesAway = milesAwayLabel(lat, lon, station);
  const emptyMetric = <T>(): HarborMetMetric<T> => ({
    reported: false,
    notReported: false,
    reading: null,
  });

  if (!relevant) {
    return {
      relevant: false,
      station,
      stationId: station.id,
      stationName: station.name,
      milesAway,
      wind: emptyMetric(),
      airTemperature: emptyMetric(),
      barometricPressure: emptyMetric(),
    };
  }

  const productPromises: Partial<Record<NyHarborMetProduct, Promise<HarborMetMetric<CoopsWindReading | CoopsScalarReading>>>> =
    {};

  for (const product of ['wind', 'air_temperature', 'air_pressure'] as const) {
    if (station.notReported.includes(product)) {
      productPromises[product] = Promise.resolve({
        reported: false,
        notReported: true,
        reading: null,
      });
      continue;
    }
    if (!station.products.includes(product)) {
      productPromises[product] = Promise.resolve({
        reported: false,
        notReported: true,
        reading: null,
      });
      continue;
    }
    if (product === 'wind') {
      productPromises.wind = fetchCoopsWind(station.id, deps).then((result) => ({
        reported: result.ok,
        notReported: false,
        reading: result.ok ? result.row : null,
      }));
    } else if (product === 'air_temperature') {
      productPromises.air_temperature = fetchCoopsScalar(station.id, 'air_temperature', {}, deps).then((result) => ({
        reported: result.ok,
        notReported: false,
        reading: result.ok ? result.row : null,
      }));
    } else {
      productPromises.air_pressure = fetchCoopsScalar(station.id, 'air_pressure', {}, deps).then((result) => ({
        reported: result.ok,
        notReported: false,
        reading: result.ok ? result.row : null,
      }));
    }
  }

  const [wind, airTemperature, barometricPressure] = await Promise.all([
    productPromises.wind ?? emptyMetric(),
    productPromises.air_temperature ?? emptyMetric(),
    productPromises.air_pressure ?? emptyMetric(),
  ]);

  return {
    relevant: true,
    station,
    stationId: station.id,
    stationName: station.name,
    milesAway,
    wind: wind as HarborMetMetric<CoopsWindReading>,
    airTemperature: airTemperature as HarborMetMetric<CoopsScalarReading>,
    barometricPressure: barometricPressure as HarborMetMetric<CoopsScalarReading>,
  };
}

async function readHarborWaterLevel(lat: number, lon: number, deps: CoopsFetchDeps = {}): Promise<HarborWaterLevelBundle> {
  const relevant = harborMeasuredRelevant(lat, lon);
  const station = nearestHarborWaterLevelStation(lat, lon);
  const milesAway = milesAwayLabel(lat, lon, station);

  if (!relevant) {
    return {
      relevant: false,
      station,
      stationId: station.id,
      stationName: station.name,
      milesAway,
      observed: null,
      predictedFeet: null,
      datum: station.datum,
    };
  }

  const observedResult = await fetchCoopsWaterLevelObserved(station.id, deps);
  const observed = observedResult.ok ? observedResult.row : null;
  let predictedFeet: number | null = null;
  if (observed?.at) {
    predictedFeet = await fetchCoopsPredictionsNear(station.id, observed.at, deps);
  }

  return {
    relevant: true,
    station,
    stationId: station.id,
    stationName: station.name,
    milesAway,
    observed,
    predictedFeet,
    datum: station.datum,
  };
}

export const loadHarborMet = unstable_cache(
  async (lat: number, lon: number) => readHarborMet(lat, lon),
  ['noaa-ny-harbor-met-v1'],
  { revalidate: 900 },
);

export const loadHarborWaterLevel = unstable_cache(
  async (lat: number, lon: number) => readHarborWaterLevel(lat, lon),
  ['noaa-ny-harbor-water-level-v1'],
  { revalidate: 900 },
);

export { readHarborMet, readHarborWaterLevel };