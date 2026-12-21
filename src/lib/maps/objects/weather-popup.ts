import { challengeListShortsForPlaceId } from '@/lib/maps/challenge-peaks-place-labels';
import { relatedLinks } from '@/lib/maps/related-links';
import type { MapPopupModel, PopupReading } from '@/lib/maps/popup-model';
import { placeIdFromPlaceHref } from '@/lib/mountain-weather/mtn-point-catalog';
import { webcamIdFromPagePath } from '@/lib/mountain-weather/webcams';

/** What a tapped weather-map point is called in the popup. Source names stay in the credit line, not here. */
const KIND_LABELS: Record<string, string> = {
  'weather-place': 'Mountain',
  'weather-forecast': 'Forecast point',
  'weather-station': 'Weather station',
  'weather-webcam': 'Webcam',
  'weather-snow': 'Snow sensor',
  'weather-observation': 'Live observation',
  'weather-lsr': 'Snow report',
  'weather-aqi': 'Air quality',
  'weather-avg': 'Avalanche weather',
  'weather-avalanche': 'Avalanche center zone',
  'weather-alert': 'Weather alert',
  'weather-zone': 'Forecast zone',
  'weather-spc': 'Storm outlook',
};

/** Station pins carry their type in `detail` (`station:summit`); the popup names the kind of station instead. */
const STATION_KIND_LABELS: Record<string, string> = {
  'station:summit': 'Summit station',
  'station:mountainside': 'Mountainside station',
  'station:road': 'Road station',
  'station:airport': 'Airport station',
  'station:weather': 'Valley / town station',
  'station:observer': 'Volunteer observer station',
};

/** The credit line for a source code the map keeps on its points. Unknown codes are shown as they are. */
const SOURCE_NAMES: Record<string, string> = {
  NWS: 'National Weather Service',
  MWO: 'Mount Washington Observatory',
  NYSM: 'NYS Mesonet',
  ASRC: 'Atmospheric Sciences Research Center, SUNY Albany',
  WEATHERLINK: 'WeatherLink station',
  AMBIENT: 'Ambient Weather station',
  RESORT: 'Resort weather station',
  OBSERVER: 'NWS cooperative observer',
  COMPASS: 'Compass road weather',
  SPC: 'NOAA Storm Prediction Center',
  NOHRSC: 'NOAA NOHRSC',
  COCORAHS: 'CoCoRaHS',
  NRCS: 'USDA NRCS',
  NWS_HYD: 'NWS hydrologic service',
  MWAC: 'Mount Washington Avalanche Center',
  NYSAC: 'NYS DEC avalanche guidance (avalanche.org)',
  places: 'NWS forecast grid',
};

/** Detail text the map keeps only to sort points into layers; it is not a fact to show. */
const LAYER_MARKERS = new Set(['avalanche', 'avg-guidance']);

export type WeatherPopupInput = {
  type: string;
  name: string;
  href: string | null;
  detail: string | null;
  stationKind?: string | null;
  liveDetail?: string | null;
  source: string | null;
  lat: number;
  lng: number;
  /** Map object id (for example a webcam id on `weather-webcam` pins). */
  objectId?: string | null;
};

type Parsed = { reading?: PopupReading; details: string[] };

function parts(detail: string): string[] {
  return detail.split(' · ').map((part) => part.trim()).filter(Boolean);
}

function sentence(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * Pull the one reading out of a point's detail text. The text was written by the layer loader from the source's own
 * numbers; this only moves them into the reading slot. Nothing is converted or worked out, and when the text has no
 * reading the popup shows the text as plain lines.
 */
function parseDetail(type: string, detail: string | null): Parsed {
  if (!detail || LAYER_MARKERS.has(detail) || detail.startsWith('station:')) return { details: [] };

  if (type === 'weather-observation') {
    const bits = parts(detail);
    const temp = bits.find((bit) => /^-?\d+(\.\d+)?°$/.test(bit));
    const age = bits.find((bit) => /^\d+m ago$/.test(bit)) ?? null;
    const rest = bits.filter((bit) => bit !== temp && bit !== age).map(sentence);
    if (!temp) return { details: age ? [...rest, age] : rest };
    return { reading: { value: temp, label: 'Temperature', tag: 'Measured', age }, details: rest };
  }

  if (type === 'weather-forecast') {
    const bits = parts(detail);
    const high = bits.map((bit) => /^H (-?\d+(\.\d+)?°)$/.exec(bit)).find(Boolean);
    const rest = bits.filter((bit) => !/^H -?\d/.test(bit)).map(sentence);
    if (!high) return { details: rest };
    return { reading: { value: high[1]!, label: 'High', tag: 'Forecast' }, details: rest };
  }

  if (type === 'weather-lsr') {
    if (/^\d/.test(detail)) return { reading: { value: detail, label: 'Snowfall report', tag: 'Reported' }, details: [] };
    return { details: [detail] };
  }

  if (type === 'weather-aqi') {
    const m = /^(.+) AQI (\d+) \((.+)\)$/.exec(detail);
    if (m) return { reading: { value: m[2]!, label: `${m[1]} AQI, ${m[3]}`, tag: 'Measured' }, details: [] };
    return { details: [detail] };
  }

  if (type === 'weather-webcam') return { details: [] };
  return { details: [detail] };
}

/**
 * The shared popup for a weather-map point: what it is, the one reading it has (with Measured, Forecast or Official
 * and its age), the source credit, and links to its page, the mountain, the nearest peak and the other maps.
 */
export function weatherPopupModel(input: WeatherPopupInput): MapPopupModel {
  const own = input.href && input.href !== '#' ? input.href : null;
  const skipForecastCrossLink =
    own != null && (input.type === 'weather-place' || input.type === 'weather-forecast');
  const links = relatedLinks({
    lat: input.lat,
    lng: input.lng,
    self: own ? { label: `Open ${input.name}`, href: own } : undefined,
    alsoOn: input.type === 'weather-station' || input.type === 'weather-webcam' ? ['community'] : [],
    exclude: skipForecastCrossLink ? [own] : [],
  });
  const stationKind = input.stationKind ?? (input.type === 'weather-station' ? input.detail : null);
  const readingType =
    input.type === 'weather-station' && input.liveDetail ? 'weather-observation' : input.type;
  const readingDetail =
    input.type === 'weather-station' && input.liveDetail ? input.liveDetail : input.detail;
  const parsed = parseDetail(readingType, readingDetail);
  const placeId = own ? placeIdFromPlaceHref(own) : null;
  const challengeLists =
    input.type === 'weather-place' && placeId ? challengeListShortsForPlaceId(placeId) : [];
  const challengeDetail = challengeLists.length > 0 ? challengeLists.join(' · ') : null;
  const details =
    challengeDetail != null ? [challengeDetail, ...parsed.details] : parsed.details;
  const kindLabel =
    input.type === 'weather-station' && stationKind && STATION_KIND_LABELS[stationKind]
      ? STATION_KIND_LABELS[stationKind]!
      : KIND_LABELS[input.type] ?? 'Weather';
  const webcamId =
    input.type === 'weather-webcam'
      ? (input.objectId ?? webcamIdFromPagePath(own))
      : undefined;

  return {
    title: input.name,
    kindLabel,
    reading: parsed.reading,
    details,
    source: input.source ? { name: SOURCE_NAMES[input.source] ?? input.source } : undefined,
    links,
    at: { lat: input.lat, lng: input.lng },
    hideGridForecastChip: input.type === 'weather-forecast',
    webcamId: webcamId ?? undefined,
  };
}

/** A time the way a hiker reads it: "Thu 5:00 AM", in the Northeast's own clock. */
export function alertTimeLabel(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString('en-US', {
    weekday: 'short',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'America/New_York',
  });
}

export type WeatherAlertPopupInput = {
  event: string;
  severity: string | null;
  headline: string | null;
  areaDesc: string | null;
  effective: string | null;
  expires: string | null;
  lat: number;
  lng: number;
};

const AREA_MAX = 160;

/** The shared popup for a shaded alert area: the NWS event, its severity as the reading, and when it ends. */
export function weatherAlertPopupModel(input: WeatherAlertPopupInput): MapPopupModel {
  const until = alertTimeLabel(input.expires);
  const from = alertTimeLabel(input.effective);
  const area = input.areaDesc && input.areaDesc.length > AREA_MAX ? `${input.areaDesc.slice(0, AREA_MAX).trimEnd()}…` : input.areaDesc;
  const details = [
    input.headline && input.headline !== input.event ? input.headline : null,
    from && until ? `${from} to ${until}` : until ? `Until ${until}` : from ? `From ${from}` : null,
  ].filter((line): line is string => Boolean(line));
  return {
    title: input.event,
    kindLabel: KIND_LABELS['weather-alert']!,
    subtitle: area ?? undefined,
    reading: input.severity && input.severity !== 'Unknown'
      ? { value: input.severity, label: 'Severity', tag: 'Official' }
      : undefined,
    details,
    source: { name: SOURCE_NAMES.NWS!, href: 'https://alerts.weather.gov/' },
    links: relatedLinks({
      lat: input.lat,
      lng: input.lng,
      self: { label: 'All active alerts', href: '/?tab=alerts' },
    }),
    at: { lat: input.lat, lng: input.lng },
  };
}
