import type { FishingGisKind, FishingGisSourceId } from '@/lib/fishing/fishing-gis-types';
import { FISHING_STATE_ATTRIBUTION } from '@/lib/fishing/fishing-gis-types';
import { fishingGisBannquetLink } from '@/lib/fishing/fishing-gis-bannquet-link';
import { fishingSourceMeta } from '@/lib/fishing/fishing-source-meta';
import { zonedStamp } from '@/lib/fishing/clock';
import { mountainGaugePageHref } from '@/lib/fishing/gauges';
import { formatObservationAge } from '@/lib/mountain-weather/format-display';
import type { MapPopupModel, PopupLink, PopupReading } from '@/lib/maps/popup-model';
import { relatedLinks } from '@/lib/maps/related-links';

export const GIS_KIND_LABELS: Record<FishingGisKind, string> = {
  trout_stream: 'Trout stream',
  special_regulation: 'Special fishing regulations',
  special_regulation_lake: 'Special regulation lake/pond',
  restricted_stream: 'Restricted stream',
  restricted_lake: 'Restricted lake/pond',
  pfr_access: 'Public fishing rights',
  streambank_fishing: 'Streambank fishing parcel',
  wild_trout: 'Wild trout water',
  boat_launch: 'Boat launch',
  fishing_pier: 'Fishing pier / platform',
  fishing_access: 'Fishing / boat access',
  dec_parking: 'Parking area',
  stocked_stream: 'Stocked stream',
  stocked_lake: 'Stocked lake',
  kids_pond: 'Kids fishing pond',
  family_fishing: 'Family-friendly fishing site',
  fishing_facility: 'Fish & wildlife facility',
  lake_guide: 'Lake or pond (fishing guide)',
  stocked_water: 'Stocked water (already stocked)',
  stocking_planned: 'Planned stocking (not yet stocked)',
  wild_trout_stream: 'Wild trout stream',
  trout_reproduction: 'Wild trout reproduce here',
  best_fishing_stream: 'Best Fishing Waters (state list)',
  best_fishing_lake: 'Best Fishing Waters (state list)',
  coastal_access: 'Coastal / saltwater access',
  fish_consumption_advisory: 'Fish consumption health advisory',
  ocean_fishing_area: 'Ocean prime fishing area',
  artificial_reef: 'Artificial reef',
  tide_station: 'NOAA tide station',
  harbor_met: 'Harbor weather (Measured)',
  harbor_water_level: 'Harbor water level (Measured, Predicted)',
  usgs_flow: 'River flow (extra gauge)',
};

/** Lakes, rivers and access sites are further from summits than pins are: look 15 miles for the nearest forecast. */
export const FISHING_LINK_RADIUS_M = 24_140;

export const FISHING_PLANNING_DISCLAIMER = 'Planning use only. Do not trespass.';

/**
 * Who published a feature, short enough for the popup's kind line ("Wild trout water · PA Fish & Boat"). One legend
 * row merges every state's layer, so each popup says which state or agency its feature came from.
 */
export const FISHING_SOURCE_SHORT: Record<FishingGisSourceId, string> = {
  'ny-dec': 'NY DEC',
  vt: 'VT ANR',
  nh: 'NH Fish & Game',
  ma: 'MassWildlife',
  pa: 'PA Fish & Boat',
  ct: 'CT DEEP',
  nj: 'NJ Fish & Wildlife',
  ri: 'RI DEM',
  me: 'Maine IFW',
  coops: 'NOAA CO-OPS',
  'coops-harbor': 'NOAA CO-OPS',
  'usgs-extra': 'USGS',
};

export type FishingPopupPoint = { lat: number; lng: number };

function kindLabel(kind: string | undefined): string {
  if (!kind) return '';
  return GIS_KIND_LABELS[kind as FishingGisKind] ?? kind;
}

function sourceShort(source: string | undefined): string {
  return FISHING_SOURCE_SHORT[(source ?? '') as FishingGisSourceId] ?? '';
}

function sourceAttribution(source: string | undefined): string {
  return FISHING_STATE_ATTRIBUTION[(source ?? '') as FishingGisSourceId] ?? '';
}

/** When a NOAA "yyyy-mm-dd hh:mm" stamp or an ISO time was read, in milliseconds; null when it is neither. */
export function fishingStampMs(raw: string | undefined | null): number | null {
  const text = (raw ?? '').trim();
  if (!text) return null;
  try {
    const ms = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}$/.test(text) ? zonedStamp(text) : Date.parse(text);
    return Number.isFinite(ms) ? ms : null;
  } catch {
    return null;
  }
}

function ageFrom(ms: number | null, now: number): string | null {
  if (ms == null) return null;
  return formatObservationAge(Math.max(0, Math.round((now - ms) / 60000)));
}

/**
 * The loaders write a feature's readings into one `detail` string, lines joined with " · " (and some lines hold
 * a " · " of their own). A piece starts a new line only when it begins like one of the known lines.
 */
const LINE_START =
  /^(Next tide:|Tide table|No tide|No upcoming|Subordinate|Water temp|Tide predictions|Open NOAA|NOAA |Tide read|Wind \(|Air temp \(|Barometric|Observation time:|Observed |Predicted |Flow |USGS|No current|Harbor met|Water level read)/;

export function splitFishingDetail(detail: string): string[] {
  const lines: string[] = [];
  for (const piece of detail.split(' · ')) {
    if (lines.length === 0 || LINE_START.test(piece)) lines.push(piece);
    else lines[lines.length - 1] += ` · ${piece}`;
  }
  return lines;
}

function takeLine(lines: string[], pattern: RegExp): { match: RegExpMatchArray | null; rest: string[] } {
  const index = lines.findIndex((line) => pattern.test(line));
  if (index < 0) return { match: null, rest: lines };
  return { match: lines[index].match(pattern), rest: lines.filter((_, i) => i !== index) };
}

const NOT_A_VALUE = /^(—|-|Not reported)/;

type Parsed = { reading?: PopupReading; lines: string[] };

/** Pulls the one reading out of a live feature's detail text; every other line stays as a detail. */
function parseLiveDetail(
  kind: string | undefined,
  detail: string,
  properties: Record<string, string | undefined>,
  now: number,
): Parsed {
  const lines = splitFishingDetail(detail);

  if (kind === 'tide_station') {
    const { match, rest } = takeLine(lines, /^Next tide: (.+)$/);
    if (!match) return { lines };
    return { reading: { value: match[1], label: 'Next tide', tag: 'Predicted', age: null }, lines: rest };
  }

  if (kind === 'harbor_water_level') {
    const { match, rest } = takeLine(lines, /^Observed water level \(measured\): (.+)$/);
    const at = lines.map((line) => line.match(/^Observation time: (.+)$/)?.[1]).find(Boolean);
    const adjusted = rest.map((line) => {
      const diff = line.match(/^Observed minus predicted: (.+)$/);
      return diff ? `Calculated: observed minus predicted ${diff[1]}` : line;
    });
    if (!match || NOT_A_VALUE.test(match[1])) return { lines: adjusted };
    return {
      reading: { value: match[1], label: 'Water level', tag: 'Measured', age: ageFrom(fishingStampMs(at), now) },
      lines: adjusted,
    };
  }

  if (kind === 'harbor_met') {
    const { match, rest } = takeLine(lines, /^Wind \(measured\): (.+)$/);
    const at = lines.map((line) => line.match(/^Observation time: (.+)$/)?.[1]).find(Boolean);
    if (!match || NOT_A_VALUE.test(match[1])) return { lines };
    return {
      reading: { value: match[1], label: 'Wind', tag: 'Measured', age: ageFrom(fishingStampMs(at), now) },
      lines: rest,
    };
  }

  if (kind === 'usgs_flow') {
    const { match, rest } = takeLine(lines, /^Flow (.+)$/);
    if (!match) return { lines };
    const read = (properties.sourceNote ?? '').match(/read (\S+)$/)?.[1];
    return {
      reading: { value: match[1], label: 'River flow', tag: 'Measured', age: ageFrom(fishingStampMs(read), now) },
      lines: rest,
    };
  }

  return { lines };
}

export const FISHING_LIVE_STATION_KINDS = new Set([
  'tide_station',
  'harbor_met',
  'harbor_water_level',
  'usgs_flow',
]);
const LIVE_KINDS = FISHING_LIVE_STATION_KINDS;

/** The Bannquet page for a feature: tide stations go straight to their station page. */
function pageLink(
  properties: Record<string, string | undefined>,
  featureId: string | undefined,
): { href: string; label: string } | null {
  const objectId = (properties.objectId ?? '').trim();
  if (properties.kind === 'tide_station' && objectId) {
    return { href: `/fishing/saltwater/station/${encodeURIComponent(objectId)}`, label: 'Tide station page' };
  }
  return fishingGisBannquetLink(properties, featureId);
}

/** The shared popup card content for a Fishing GIS feature (any state, any legend row). */
export function fishingGisPopupModel(
  properties: Record<string, string | undefined>,
  featureId: string | undefined,
  at: FishingPopupPoint,
  now: number = Date.now(),
): MapPopupModel {
  const name = (properties.name ?? '').trim();
  const water = (properties.water ?? '').trim();
  const label = kindLabel(properties.kind);
  const short = sourceShort(properties.source);
  const detail = (properties.detail ?? '').trim();

  const parsed: Parsed = detail
    ? LIVE_KINDS.has(properties.kind ?? '')
      ? parseLiveDetail(properties.kind, detail, properties, now)
      : { lines: [detail] }
    : { lines: [] };

  const details = [...parsed.lines];
  if (properties.regulation) details.push(`Regs (check current): ${properties.regulation}`);
  details.push(FISHING_PLANNING_DISCLAIMER);

  const meta = fishingSourceMeta(properties.source ?? '');
  const officialHref = (properties.href || meta?.infoUrl || '').trim();
  const page = pageLink(properties, featureId);
  const links: PopupLink[] = relatedLinks({
    radiusM: FISHING_LINK_RADIUS_M,
    lat: at.lat,
    lng: at.lng,
    self: page ?? undefined,
    exclude: officialHref ? [officialHref] : [],
  });
  if (officialHref) {
    links.push({ kind: 'source', label: 'Official source', href: officialHref, external: true });
  }

  const sourceName = (properties.sourceNote ?? '').trim() || sourceAttribution(properties.source);

  return {
    title: name || water || label || 'Site',
    kindLabel: [label || 'Fishing', short].filter(Boolean).join(' · '),
    subtitle: water && water !== name ? water : undefined,
    reading: parsed.reading,
    details,
    source: sourceName ? { name: sourceName } : undefined,
    links,
  };
}

/** River gauge, lake and stocking pins (the place sources). */
export function fishingPlacePopupModel(
  properties: Record<string, string | undefined>,
  at: FishingPopupPoint,
): MapPopupModel {
  const kind = properties.kind ?? '';
  const href = (properties.href ?? '').trim();
  const external = properties.external === 'true';
  const status = (properties.status ?? '').trim();
  const isGauge = kind === 'River' && Boolean(properties.site);

  const details: string[] = [];
  let reading: PopupReading | undefined;
  if (kind === 'Stocking') {
    if (status) reading = { value: status, label: 'Stocking', tag: 'Reported', age: null };
  } else if (kind === 'River' && (properties.flow ?? '').trim()) {
    const ms = fishingStampMs(properties.flowAt);
    reading = {
      value: (properties.flow ?? '').trim(),
      label: 'River flow',
      tag: 'Measured',
      age: ageFrom(ms, Date.now()),
    };
    if (status) details.push(`Flow vs typical for this date (calculated): ${status}`);
  } else if (status && kind === 'River') {
    details.push(`Flow vs typical for this date (calculated): ${status}`);
  } else if (status) {
    details.push(status);
  }
  if (isGauge) {
    details.push('USGS flow when current; verdict compares to typical for this date.');
  }

  const gaugePage =
    isGauge && !external ? mountainGaugePageHref(properties.site) ?? null : null;
  const selfPage =
    href && !external && (!isGauge || gaugePage)
      ? { label: isGauge ? 'Gauge page' : 'Page', href: isGauge ? gaugePage! : href }
      : undefined;
  const links = relatedLinks({
    radiusM: FISHING_LINK_RADIUS_M,
    lat: at.lat,
    lng: at.lng,
    self: selfPage,
  });
  if (href && external) links.push({ kind: 'source', label: 'Site', href, external: true });

  return {
    title: (properties.name ?? '').trim() || 'Water',
    kindLabel: kind === 'River' ? 'River gauge' : kind || 'Water',
    reading,
    details,
    source: isGauge ? { name: 'USGS Water Data', href: 'https://waterdata.usgs.gov/' } : undefined,
    links,
  };
}

/** A crew put-in pin from the shared pins table. */
export function fishingCommunityPutInPopupModel(
  properties: Record<string, string | undefined>,
  at: FishingPopupPoint,
): MapPopupModel {
  const title = (properties.name ?? '').trim() || 'Put-in';
  const who = properties.who;
  const href = properties.href;
  return {
    title,
    kindLabel: 'Put-in',
    photoUrl: properties.thumb ?? null,
    source: who ? { name: `Added by ${who}`, href: href ?? undefined } : undefined,
    links: relatedLinks({
      lat: at.lat,
      lng: at.lng,
      radiusM: FISHING_LINK_RADIUS_M,
      self: href ? { label: 'Pin page', href } : undefined,
    }),
  };
}

/** NY angler parking and the other states' parking features. */
export function fishingParkingPopupModel(
  properties: Record<string, string | undefined>,
  at: FishingPopupPoint,
): MapPopupModel {
  const name = (properties.name ?? properties.water ?? '').trim();
  const label = kindLabel(properties.kind) || 'Parking area';
  const place = [properties.town, properties.county].filter(Boolean).join(', ');
  const details: string[] = [];
  if (place) details.push(place);
  if (properties.road) details.push(properties.road);
  if (properties.parkingNumber) details.push(`Parking ${properties.parkingNumber}`);
  if (properties.stocked) details.push(`Stocked: ${properties.stocked}`);
  if (properties.troutPresent) details.push(`Trout present: ${properties.troutPresent}`);

  const links = relatedLinks({ lat: at.lat, lng: at.lng, radiusM: FISHING_LINK_RADIUS_M });
  for (const [href, text] of [
    [properties.mapHref, 'PDF map'],
    [properties.rulesHref, 'Special regulations'],
    [properties.href, properties.source === 'ny-dec' ? 'NYSDEC' : 'Open data listing'],
  ] as const) {
    if (href) links.push({ kind: 'source', label: text, href, external: true });
  }
  const attribution = sourceAttribution(properties.source);
  return {
    title: name || label,
    kindLabel: ['Fishing parking', sourceShort(properties.source)].filter(Boolean).join(' · '),
    details,
    source: attribution ? { name: attribution } : undefined,
    links,
  };
}

/** What a tapped feature shows when its details could not be built, so the popup is never blank. */
export function fishingPopupFailureModel(): MapPopupModel {
  return {
    title: 'This spot',
    kindLabel: 'Fishing map',
    note: 'Its details could not be shown. Zoom in and tap it again.',
    links: [],
  };
}

/** Builds a popup model, falling back to the failure card if anything about the feature is malformed. */
export function safeFishingPopupModel(build: () => MapPopupModel): MapPopupModel {
  try {
    return build();
  } catch {
    return fishingPopupFailureModel();
  }
}

export async function enrichFishingLiveStationProperties(
  properties: Record<string, string>,
  origin: string,
  lng: number,
  lat: number,
): Promise<Record<string, string>> {
  const kind = properties.kind;
  if (!kind || !FISHING_LIVE_STATION_KINDS.has(kind) || (properties.detail ?? '').trim()) return properties;
  const objectId = (properties.objectId ?? '').trim();
  if (!objectId) return properties;
  try {
    const url = new URL(`${origin}/api/fishing/station-popup`);
    url.searchParams.set('kind', kind);
    url.searchParams.set('objectId', objectId);
    url.searchParams.set('lon', String(lng));
    url.searchParams.set('lat', String(lat));
    if (properties.name) url.searchParams.set('name', properties.name);
    const response = await fetch(url);
    if (!response.ok) return properties;
    const body = (await response.json()) as { detail?: string; sourceNote?: string };
    return {
      ...properties,
      ...(body.detail != null ? { detail: body.detail } : {}),
      ...(body.sourceNote != null ? { sourceNote: body.sourceNote } : {}),
    };
  } catch {
    return properties;
  }
}
