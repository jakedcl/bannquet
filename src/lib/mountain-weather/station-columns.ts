import type { NwsStationField } from '@/lib/mountain-weather/mansfield-types';
import type { ConditionsSource } from '@/lib/mountain-weather/conditions-stations';
import type { StationField } from '@/lib/mountain-weather/station-fields/types';

/**
 * The columns of the Stations table, in the order they appear: the measurement
 * most stations send first, the ones only a few send last. The order is fixed
 * here, not recalculated, so columns never jump around. Temperature, wind, gust,
 * snow depth and feels-like have their own fields on a station row; the rest are
 * read into `columns` by id.
 *
 * Nothing is calculated: a value is shown only if the station's source sent it
 * (units are converted, never worked out). Where sources define a measurement
 * differently the `note` says so.
 */
export type ColumnId =
  | 'humidity'
  | 'windDir'
  | 'pressure'
  | 'precipDay'
  | 'solar'
  | 'soilTemp'
  | 'soilMoisture'
  | 'dewPoint'
  | 'visibility'
  | 'highDay'
  | 'lowDay'
  | 'windLull'
  | 'snowfallDay'
  | 'pressureSeaLevel'
  | 'precipHour';

export type ColumnValues = Partial<Record<ColumnId, number>>;

export type ColumnDef = {
  id: ColumnId;
  header: string;
  shortHeader: string;
  decimals: number;
  note: string;
};

/** In coverage order, most stations first. */
export const EXTRA_COLUMNS: ColumnDef[] = [
  { id: 'humidity', header: 'Humidity (%)', shortHeader: 'Hum', decimals: 0, note: 'Relative humidity.' },
  { id: 'windDir', header: 'Wind from (°)', shortHeader: 'Dir', decimals: 0, note: 'The direction the wind blows from, in degrees (0 or 360 is north, 90 east).' },
  { id: 'pressure', header: 'Station pressure (inHg)', shortHeader: 'Press', decimals: 2, note: 'The actual air pressure at the station, not adjusted to sea level, so mountain stations read low. Converted from millibars where the source uses them.' },
  { id: 'precipDay', header: 'Precip, source’s day (in)', shortHeader: 'Precip', decimals: 2, note: 'Each source defines its day differently: NY Mesonet since 00:00 UTC (7 PM Eastern), Mad River Glen and Saddleback since local midnight, observers for their own observation day. Do not compare across sources. The MW Mesonet’s accumulation has no stated start, so it is left out.' },
  { id: 'solar', header: 'Solar (W/m²)', shortHeader: 'Sun', decimals: 0, note: 'Sunlight reaching the sensor.' },
  { id: 'soilTemp', header: 'Soil temp (°F)', shortHeader: 'Soil', decimals: 1, note: 'NY Mesonet at 5 cm deep; the MW Mesonet does not say the depth.' },
  { id: 'soilMoisture', header: 'Soil moisture (m³/m³)', shortHeader: 'Soil H₂O', decimals: 2, note: 'Share of the soil that is water, by volume (0.30 is 30 percent). NY Mesonet at 5 cm deep; the MW Mesonet does not say the depth.' },
  { id: 'dewPoint', header: 'Dew point (°F)', shortHeader: 'Dew', decimals: 0, note: 'Dew point as the station reports it.' },
  { id: 'visibility', header: 'Visibility (mi)', shortHeader: 'Vis', decimals: 1, note: 'Reported by NWS stations (mostly airports) and the state road weather stations only.' },
  { id: 'highDay', header: 'High, source’s day (°F)', shortHeader: 'High', decimals: 0, note: 'The day’s high as the source reports it. Saddleback: today. Observers: their observation day, which is usually yesterday or this morning.' },
  { id: 'lowDay', header: 'Low, source’s day (°F)', shortHeader: 'Low', decimals: 0, note: 'The day’s low as the source reports it. Saddleback: today. Observers: their observation day.' },
  { id: 'windLull', header: 'Wind lull (mph)', shortHeader: 'Lull', decimals: 0, note: 'The calmest wind in the reporting interval. MW Mesonet only.' },
  { id: 'snowfallDay', header: 'Snowfall, source’s day (in)', shortHeader: 'Snowfall', decimals: 1, note: 'New snow over the source’s day: observers for the last day, the MW Mesonet’s Tuckerman Headwall for its day.' },
  { id: 'pressureSeaLevel', header: 'Sea-level pressure (inHg)', shortHeader: 'SL press', decimals: 2, note: 'Pressure adjusted to sea level, as the station reports it. Only a few stations send it.' },
  { id: 'precipHour', header: 'Precip, last hour (in)', shortHeader: 'Precip 1h', decimals: 2, note: 'Rain in the last hour, from the few stations that report it.' },
];

export function formatColumnValue(id: ColumnId, value: number | undefined): string {
  if (value === undefined || !Number.isFinite(value)) return '—';
  const def = EXTRA_COLUMNS.find((c) => c.id === id);
  return value.toFixed(def?.decimals ?? 0);
}

const round = (n: number, d: number) => Math.round(n * 10 ** d) / 10 ** d;

// ---- Mapping each source's own keys to columns. First usable value wins (parsers list the primary sensor first).

type Rule = { id: ColumnId; convert?: (value: number, unit: string | null) => number };

const mbToInHg = (value: number, unit: string | null) => (unit === 'mb' ? round(value * 0.02953, 2) : value);

const RULES: Partial<Record<ConditionsSource, Record<string, Rule>>> = {
  MWO: {
    relative_humidity: { id: 'humidity' },
    wind_direction: { id: 'windDir' },
    barometric_pressure: { id: 'pressure', convert: mbToInHg },
    solar_radiation_sw: { id: 'solar' },
    soil_temperature: { id: 'soilTemp' },
    soil_vwc: { id: 'soilMoisture' },
    dew_point: { id: 'dewPoint' },
    wind_speed_min: { id: 'windLull' },
    daily_snowfall: { id: 'snowfallDay' },
  },
  NYSM: {
    relative_humidity: { id: 'humidity' },
    wind_direction: { id: 'windDir' },
    station_pressure: { id: 'pressure', convert: mbToInHg },
    solar_insolation: { id: 'solar' },
    soil_temperature_5cm: { id: 'soilTemp' },
    soil_moisture_5cm: { id: 'soilMoisture' },
    precip_since_00Z: { id: 'precipDay' },
  },
  AMBIENT: {
    'lastData.humidity': { id: 'humidity' },
    'lastData.winddir': { id: 'windDir' },
    'lastData.baromabsin': { id: 'pressure' },
    'lastData.baromrelin': { id: 'pressureSeaLevel' },
    'lastData.dailyrainin': { id: 'precipDay' },
    'lastData.hourlyrainin': { id: 'precipHour' },
  },
  WEATHERLINK: {
    humidity: { id: 'humidity' },
    windDirection: { id: 'windDir' },
    rain: { id: 'precipDay' },
    hiTemp: { id: 'highDay' },
    loTemp: { id: 'lowDay' },
  },
  OBSERVER: {
    snow: { id: 'snowfallDay' },
    max_tmpf: { id: 'highDay' },
    min_tmpf: { id: 'lowDay' },
    pday: { id: 'precipDay' },
  },
};

/** Column values from a source's parsed station fields (the station-page parsers). */
export function columnsFromParsed(source: ConditionsSource, fields: StationField[]): ColumnValues {
  const rules = RULES[source];
  const out: ColumnValues = {};
  if (!rules) return out;
  for (const field of fields) {
    const rule = rules[field.sourceKey];
    if (!rule || out[rule.id] !== undefined || field.qc === 'failed' || typeof field.value !== 'number') continue;
    out[rule.id] = rule.convert ? rule.convert(field.value, field.unit) : field.value;
  }
  return out;
}

// ---- NWS: its own field list, with units as the NWS sends them.

const numeric = (field: NwsStationField | undefined): number | null => {
  if (!field || field.qcFailed || field.value === null || field.value === '') return null;
  const n = typeof field.value === 'number' ? field.value : Number(field.value);
  return Number.isFinite(n) ? n : null;
};

export function columnsFromNws(fields: NwsStationField[]): ColumnValues {
  const get = (key: string) => {
    const field = fields.find((f) => f.key === key);
    const n = numeric(field);
    return n === null || !field ? null : { n, unit: field.unit };
  };
  const out: ColumnValues = {};
  const humidity = get('relativeHumidity');
  if (humidity) out.humidity = round(humidity.n, 0);
  const dir = get('windDirection');
  if (dir) out.windDir = round(dir.n, 0);
  const station = get('barometricPressure');
  if (station && station.unit === 'Pa') out.pressure = round(station.n / 3386.389, 2);
  const sea = get('seaLevelPressure');
  if (sea && sea.unit === 'Pa') out.pressureSeaLevel = round(sea.n / 3386.389, 2);
  const dew = get('dewpoint');
  if (dew) out.dewPoint = round(dew.unit === '°C' ? dew.n * 1.8 + 32 : dew.n, 0);
  const vis = get('visibility');
  if (vis) out.visibility = round(vis.unit === 'm' ? vis.n / 1609.344 : vis.unit === 'km' ? vis.n * 0.621371 : vis.n, 1);
  const hour = get('precipitationLastHour');
  if (hour) out.precipHour = round(hour.unit === 'mm' ? hour.n / 25.4 : hour.n, 2);
  return out;
}
