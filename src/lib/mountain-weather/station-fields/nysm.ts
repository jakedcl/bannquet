import {
  type FieldGroup,
  type ParsedStation,
  type StationDetail,
  type StationField,
  cToF,
  dateText,
  humanize,
  mmToIn,
  mpsToMph,
  numberOrNull,
} from './types';

const KNOWN: Record<string, { label: string; group: FieldGroup; primary?: boolean }> = {
  relative_humidity: { label: 'Relative humidity', group: 'moisture' },
  temperature_2m: { label: 'Air temperature at 2 m', group: 'temperature', primary: true },
  temperature_9m: { label: 'Air temperature at 9 m', group: 'temperature' },
  solar_insolation: { label: 'Solar radiation', group: 'sun' },
  station_pressure: { label: 'Station pressure', group: 'pressure' },
  wind_speed: { label: 'Wind speed', group: 'wind', primary: true },
  wind_maximum: { label: 'Strongest wind in the interval', group: 'wind', primary: true },
  wind_direction: { label: 'Wind direction', group: 'wind' },
  precip_since_00Z: { label: 'Precipitation since 00:00 UTC', group: 'precipitation' },
  soil_temperature_5cm: { label: 'Soil temperature at 5 cm', group: 'soil' },
  soil_temperature_25cm: { label: 'Soil temperature at 25 cm', group: 'soil' },
  soil_temperature_50cm: { label: 'Soil temperature at 50 cm', group: 'soil' },
  soil_moisture_5cm: { label: 'Soil moisture at 5 cm', group: 'soil' },
  soil_moisture_25cm: { label: 'Soil moisture at 25 cm', group: 'soil' },
  soil_moisture_50cm: { label: 'Soil moisture at 50 cm', group: 'soil' },
  snow_depth: { label: 'Snow depth', group: 'snow' },
};

function convert(value: number, unit: string): { value: number; unit: string | null } {
  if (unit === 'degC') return { value: cToF(value), unit: '°F' };
  if (unit === 'm/s') return { value: mpsToMph(value), unit: 'mph' };
  if (unit === 'mm') return { value: mmToIn(value), unit: 'in' };
  if (unit === '%') return { value, unit: '%' };
  if (unit === 'degrees') return { value, unit: '°' };
  if (unit === 'watt/m**2') return { value, unit: 'W/m²' };
  if (unit === 'mbar') return { value, unit: 'mb' };
  if (unit === 'm**3/m**3') return { value, unit: 'm³/m³' };
  return { value, unit: unit || null };
}

/** "20261130T181000" (UTC) to an ISO string. */
function isoFromStamp(stamp: string): string | null {
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})$/.exec(stamp.trim());
  return m ? `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}Z` : null;
}

/**
 * Parses a NYS Mesonet `latest` CSV (header row, newest row). `metaText` is the
 * optional GeoJSON Feature for the same station from the Mesonet's station list.
 */
export function parseNysmStation(csvText: string, metaText?: string | null): ParsedStation {
  const lines = csvText.split(/\r?\n/).filter((l) => l.trim() !== '');
  if (lines.length < 2) throw new Error('NYS Mesonet CSV had no data row');
  const headers = lines[0].split(',');
  const cells = lines[lines.length - 1].split(',');
  const fields: StationField[] = [];
  const details: StationDetail[] = [];
  const ignored: ParsedStation['ignored'] = [];
  let observedAt: string | null = null;

  headers.forEach((header, i) => {
    const key = header.replace(/\s*\[.*$/, '').trim();
    const unit = /\[(.*)\]/.exec(header)?.[1]?.trim() ?? '';
    const cell = (cells[i] ?? '').trim();
    if (key === 'datetime') {
      observedAt = isoFromStamp(cell);
      return;
    }
    if (key === 'station') {
      if (cell) details.push({ sourceKey: key, label: 'Station ID', value: cell });
      return;
    }
    if (key === 'latitude' || key === 'longitude' || key === 'elevation') {
      const n = numberOrNull(cell);
      if (n !== null) {
        const text =
          key === 'elevation'
            ? `${Math.round(n * 3.28084).toLocaleString('en-US')} ft (${n} m)`
            : key === 'longitude'
              ? `${n}° W`
              : `${n}° N`;
        details.push({ sourceKey: key, label: humanize(key), value: text });
      }
      return;
    }
    const n = numberOrNull(cell);
    if (n === null) return; // the station sent a blank for this one
    const known = KNOWN[key];
    const converted = convert(n, unit);
    fields.push({
      sourceKey: key,
      label: known?.label ?? humanize(key),
      group: known?.group ?? 'other',
      value: converted.value,
      unit: converted.unit,
      primary: known?.primary,
    });
  });

  if (metaText) {
    try {
      const props = (JSON.parse(metaText) as { properties?: Record<string, unknown>; geometry?: unknown }).properties ?? {};
      const LABELS: Record<string, string> = {
        stid: 'Station code',
        number: 'Station number',
        name: 'Name',
        city: 'Nearest town',
        county: 'County',
        distance: 'Distance from town (mi)',
        direction: 'Direction from town',
        elev: 'Elevation (meters)',
        commissioned: 'In service since',
        decommissioned: 'Taken out of service',
        state: 'State',
        climate_division: 'Climate division',
        climate_division_name: 'Climate division name',
      };
      for (const [key, raw] of Object.entries(props)) {
        if (key === 'lat' || key === 'lon') {
          ignored.push({ sourceKey: `meta.${key}`, reason: 'already shown from the reading (latitude, longitude)' });
          continue;
        }
        if (raw === null || raw === undefined || raw === '') continue;
        let text = String(raw);
        if (key === 'commissioned' || key === 'decommissioned') text = dateText(Number(raw)) ?? text;
        details.push({ sourceKey: `meta.${key}`, label: LABELS[key] ?? humanize(key), value: text });
      }
    } catch {
      // the station list entry is optional
    }
  }

  return { observedAt, fields, details, ignored };
}
