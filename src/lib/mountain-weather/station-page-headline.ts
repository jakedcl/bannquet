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

export type StationHeadline = {
  /** Inline headline chunks (joined with · in the UI). */
  parts: string[];
  feelsLike: string | null;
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

  const parts: string[] = [];
  const hasWeather = Boolean(air || wind);

  if (air) {
    const text = formatStationFieldValue(air);
    parts.push(text.includes('°') ? text : `${text}°F`);
  }

  if (wind) {
    let windPart = formatStationFieldValue(wind);
    const extras: string[] = [];
    if (gust && gust !== wind) extras.push(`gust ${formatStationFieldValue(gust)}`);
    const dir = direction ? windDirectionText(direction) : null;
    if (dir) extras.push(`from ${dir}`);
    if (extras.length > 0) windPart = `${windPart} (${extras.join(', ')})`;
    parts.push(windPart);
  }

  if (humidity) parts.push(`${formatStationFieldValue(humidity)} RH`);

  if (!hasWeather) {
    if (snowDepth) parts.push(formatStationFieldValue(snowDepth));
    if (snowfall) parts.push(formatStationFieldValue(snowfall));
  } else if (snowDepth) {
    parts.push(formatStationFieldValue(snowDepth));
  }

  const feels = chill ?? heat;
  const feelsLike = feels
    ? chill
      ? `Wind chill ${formatStationFieldValue(feels)}`
      : `Heat index ${formatStationFieldValue(feels)}`
    : null;

  return { parts, feelsLike };
}