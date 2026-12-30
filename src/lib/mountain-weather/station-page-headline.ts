import type { StationField } from '@/lib/mountain-weather/station-fields/types';
import { compassPoint } from '@/lib/weather-extremes';

export function formatStationFieldValue(field: StationField): string {
  const value = typeof field.value === 'number' ? field.value.toLocaleString('en-US') : field.value;
  return field.unit ? `${value}${field.unit === '°F' || field.unit === '°' || field.unit === '%' ? '' : ' '}${field.unit}` : String(value);
}

function usable(field: StationField): boolean {
  return field.qc !== 'failed';
}

function pick(fields: StationField[], match: (field: StationField) => boolean): StationField | undefined {
  const list = fields.filter(usable);
  return list.find((field) => field.primary && match(field)) ?? list.find(match);
}

function isAirTemperature(field: StationField): boolean {
  if (field.group !== 'temperature') return false;
  if (field.sourceKey === 'windChill' || field.sourceKey === 'heatIndex') return false;
  if (/max|min/i.test(field.sourceKey) || /last 24|high|low/i.test(field.label)) return false;
  return true;
}

function isSustainedWind(field: StationField): boolean {
  if (field.group !== 'wind') return false;
  const key = field.sourceKey.toLowerCase();
  const label = field.label.toLowerCase();
  if (key.includes('direction') || label.includes('direction') || key === 'drct') return false;
  if (key.includes('peak') || key.includes('gust') || label.includes('peak') || label.includes('gust')) return false;
  if (key.includes('min') || label.includes('minimum')) return false;
  return key.includes('speed') || label.includes('wind speed') || key === 'sknt';
}

function isWindGust(field: StationField): boolean {
  if (field.group !== 'wind') return false;
  const key = field.sourceKey.toLowerCase();
  const label = field.label.toLowerCase();
  return key.includes('gust') || key.includes('peak') || label.includes('gust') || label.includes('peak');
}

function isWindDirection(field: StationField): boolean {
  if (field.group !== 'wind') return false;
  const key = field.sourceKey.toLowerCase();
  const label = field.label.toLowerCase();
  return key.includes('direction') || label.includes('direction') || key === 'drct';
}

function isRelativeHumidity(field: StationField): boolean {
  if (field.group !== 'moisture') return false;
  const key = field.sourceKey.toLowerCase();
  const label = field.label.toLowerCase();
  return key.includes('humid') || label.includes('humidity') || key === 'relh';
}

function isSnowDepth(field: StationField): boolean {
  if (field.group !== 'snow') return false;
  const key = field.sourceKey.toLowerCase();
  const label = field.label.toLowerCase();
  return key === 'snowd' || label.includes('snow depth') || (label.includes('snow') && label.includes('ground'));
}

function isSnowfall(field: StationField): boolean {
  if (field.group !== 'snow') return false;
  const key = field.sourceKey.toLowerCase();
  const label = field.label.toLowerCase();
  if (isSnowDepth(field)) return false;
  return key === 'snow' || label.includes('snowfall') || label.includes('new snow');
}

function windDirectionText(field: StationField): string | null {
  const raw = typeof field.value === 'number' ? field.value : Number(field.value);
  if (!Number.isFinite(raw)) return null;
  const deg = `${Math.round(raw)}°`;
  const point = compassPoint(raw);
  return `${deg} ${point}`;
}

export type StationHeadlineStat = {
  label: string;
  value: string;
  /** Second line under the number, e.g. gust and direction. */
  detail: string | null;
};

export type StationHeadline = {
  /** Biggest readings first, one per tile. */
  stats: StationHeadlineStat[];
};

/** Picks the readings that belong in the station page hero line. */
export function buildStationHeadline(fields: StationField[]): StationHeadline {
  const air = pick(fields, isAirTemperature);
  const wind = pick(fields, isSustainedWind);
  const gust = pick(fields, isWindGust);
  const direction = pick(fields, isWindDirection);
  const humidity = pick(fields, isRelativeHumidity);
  const chill = pick(fields, (f) => f.sourceKey === 'windChill');
  const heat = pick(fields, (f) => f.sourceKey === 'heatIndex');
  const snowDepth = pick(fields, isSnowDepth);
  const snowfall = pick(fields, isSnowfall);

  const stats: StationHeadlineStat[] = [];
  const hasWeather = Boolean(air || wind);

  if (air) {
    const text = formatStationFieldValue(air);
    const feels = chill ?? heat;
    stats.push({
      label: 'Air temperature',
      value: text.includes('°') ? text : `${text}°F`,
      detail: feels ? `${chill ? 'Wind chill' : 'Heat index'} ${formatStationFieldValue(feels)}` : null,
    });
  }

  if (wind) {
    const extras: string[] = [];
    if (gust && gust !== wind) extras.push(`gust ${formatStationFieldValue(gust)}`);
    const dir = direction ? windDirectionText(direction) : null;
    if (dir) extras.push(`from ${dir}`);
    const detail = extras.join(', ');
    stats.push({
      label: 'Wind',
      value: formatStationFieldValue(wind),
      detail: detail ? detail[0].toUpperCase() + detail.slice(1) : null,
    });
  }

  if (humidity) stats.push({ label: 'Humidity', value: formatStationFieldValue(humidity), detail: null });
  if (snowDepth) stats.push({ label: 'Snow on the ground', value: formatStationFieldValue(snowDepth), detail: null });
  if (!hasWeather && snowfall) stats.push({ label: 'New snow', value: formatStationFieldValue(snowfall), detail: null });

  return { stats };
}