import {
  type FieldGroup,
  type ParsedStation,
  type StationDetail,
  type StationField,
  cToF,
  humanize,
  knotsToMph,
  mmToIn,
  mpsToMph,
  numberOrNull,
  dateText,
} from './types';

function groupOf(key: string): FieldGroup {
  if (key.includes('soil')) return 'soil';
  if (key.includes('snow')) return 'snow';
  if (key.includes('precip')) return 'precipitation';
  if (key.includes('wind')) return 'wind';
  if (key.includes('humid') || key.includes('dew')) return 'moisture';
  if (key.includes('pressure')) return 'pressure';
  if (key.includes('solar')) return 'sun';
  if (key.includes('temp')) return 'temperature';
  return 'other';
}

/** The measurement the Conditions table reads, and which sensor of it. */
const PRIMARY_KEYS = new Set(['air_temperature', 'wind_speed', 'wind_speed_peak']);

function convert(value: number, symbol: string): { value: number; unit: string | null } {
  switch (symbol) {
    case 'degC':
      return { value: cToF(value), unit: '°F' };
    case 'mps':
      return { value: mpsToMph(value), unit: 'mph' };
    case 'kt':
      return { value: knotsToMph(value), unit: 'mph' };
    case 'mm':
      return { value: mmToIn(value), unit: 'in' };
    case 'percent':
      return { value, unit: '%' };
    case 'deg':
      return { value, unit: '°' };
    default:
      return { value, unit: symbol || null };
  }
}

const META_LABELS: Record<string, string> = {
  stationId: 'Observatory record number',
  stationLongName: 'Name',
  stationName: 'Short name',
  synopticID: 'Synoptic ID',
  stationStartDate: 'In service since',
  stationDecommissionDate: 'Taken out of service',
  elevationMasl: 'Elevation',
  geographicalDescription: 'Where it is',
  nwsWfoCounty: 'County code',
  fipsIdentifier: 'County FIPS code',
  nwsStationId: 'NWS station ID',
  stationStructure: 'Mounting',
  temp1HeightM: 'Temperature sensor 1 height',
  temp2HeightM: 'Temperature sensor 2 height',
  rhHeightM: 'Humidity sensor height',
  wind1HeightM: 'Wind sensor 1 height',
  wind2HeightM: 'Wind sensor 2 height',
  raingaugeHeightM: 'Rain gauge height',
  raingaugeStructure: 'Rain gauge type',
  roughnessClassifcation: 'Terrain roughness',
};

/** Parses `/api/v2/stations/<id>/latest` from the Mount Washington Observatory mesonet. */
export function parseMwoStation(jsonText: string): ParsedStation {
  const doc = JSON.parse(jsonText) as {
    stationId?: string;
    metadata?: Record<string, unknown>;
    latest?: {
      date?: string;
      measurements?: Array<{
        measurement_key?: string;
        measurement_name?: string;
        unitSymbol?: string;
        sensors?: Array<{ instrument_id?: unknown; instrument_notes?: string; value?: unknown; qa_flag?: unknown }>;
      }>;
    } | null;
  };
  const fields: StationField[] = [];
  const details: StationDetail[] = [];
  const ignored: ParsedStation['ignored'] = [{ sourceKey: 'stationId', reason: 'the page address already says which station' }];

  for (const [key, raw] of Object.entries(doc.metadata ?? {})) {
    if (raw === null || raw === undefined || raw === '') continue;
    let text = String(raw);
    if (key === 'stationStartDate' || key === 'stationDecommissionDate') text = dateText(text) ?? text;
    if (key === 'elevationMasl' && typeof raw === 'number') text = `${Math.round(raw * 3.28084).toLocaleString('en-US')} ft (${raw} m)`;
    if (/HeightM$/.test(key) && typeof raw === 'number') text = `${raw} m`;
    details.push({ sourceKey: `metadata.${key}`, label: META_LABELS[key] ?? humanize(key), value: text });
  }

  for (const measurement of doc.latest?.measurements ?? []) {
    const key = measurement.measurement_key ?? '';
    const sensors = measurement.sensors ?? [];
    let primarySeen = false;
    sensors.forEach((sensor, index) => {
      const n = numberOrNull(sensor.value);
      if (n === null) return;
      const converted = convert(n, measurement.unitSymbol ?? '');
      const notes = (sensor.instrument_notes ?? '').trim();
      const sensorLabel = notes && !/^sensor data n\/a$/i.test(notes) ? notes : sensors.length > 1 ? `Sensor ${index + 1}` : null;
      const passed = sensor.qa_flag === 0;
      const primary = PRIMARY_KEYS.has(key) && passed && !primarySeen;
      if (primary) primarySeen = true;
      fields.push({
        sourceKey: key,
        label: measurement.measurement_name || humanize(key),
        group: groupOf(key),
        value: converted.value,
        unit: converted.unit,
        sensor: sensorLabel,
        primary,
        qc: passed ? 'ok' : 'failed',
      });
    });
  }

  return { observedAt: doc.latest?.date ?? null, fields, details, ignored };
}
