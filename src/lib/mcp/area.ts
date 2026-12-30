import { milesBetween } from '@/lib/mountain-weather/geo-miles';
import { normalizeSearchText } from '@/lib/site-search';

/** One Bannquet mountain section (a range or region with weather pages), flattened for area lookups. */
export type AreaSection = {
  state: string;
  stateName: string;
  id: string;
  title: string;
  places: Array<{ id: string; name: string; lat: number; lng: number; elevationFt: number | null; isBase: boolean }>;
};

export type AreaPoint = { name: string; lat: number; lng: number };

/** What an area question means: a set of sections, a set of states, or a circle. */
export type ResolvedArea = {
  label: string;
  /** Mountain sections in the area. Empty for a circle. */
  sections: AreaSection[];
  /** Gauge regions (river board regions) that belong to the area. */
  gaugeRegions: string[];
  /** Two-letter state codes, lower case, when the area is a whole state. */
  states: string[];
  /** A circle that covers the area, used for rivers, webcams and the circle form. */
  center: { lat: number; lng: number } | null;
  radiusMi: number | null;
};

const STATE_NAMES: Record<string, string> = {
  ny: 'new york',
  vt: 'vermont',
  nh: 'new hampshire',
  me: 'maine',
  ma: 'massachusetts',
  nj: 'new jersey',
};

const STATE_GAUGE_REGIONS: Record<string, string[]> = {
  ny: ['Catskills', 'Adirondacks', 'New York'],
  vt: ['Greens'],
  nh: ['Whites'],
  me: ['Maine'],
  ma: ['Massachusetts'],
  nj: ['New Jersey'],
};

/** Common names for ranges that span more than one Bannquet section. */
const RANGE_ALIASES: Array<{ pattern: RegExp; label: string; section: (section: AreaSection) => boolean; gaugeRegions: string[] }> = [
  {
    pattern: /\b(adirondacks?|adk|adks|high peaks)\b/,
    label: 'Adirondacks',
    section: (s) => s.id.includes('adirondack'),
    gaugeRegions: ['Adirondacks'],
  },
  {
    pattern: /\b(white mountains?|white mtns?|whites)\b/,
    label: 'White Mountains',
    section: (s) => ['presidential-range', 'franconia-pemi', 'mount-washington-valley'].includes(s.id),
    gaugeRegions: ['Whites'],
  },
  {
    pattern: /\b(green mountains?|green mtns?|greens)\b/,
    label: 'Green Mountains',
    section: (s) => s.id.includes('greens') || s.id === 'jay-peak',
    gaugeRegions: ['Greens'],
  },
  {
    pattern: /\b(catskills?)\b/,
    label: 'Catskills',
    section: (s) => s.id === 'catskill-mountains',
    gaugeRegions: ['Catskills'],
  },
];

const AREA_PAD_MI = 10;
export const AREA_DEFAULT_RADIUS_MI = 20;
export const AREA_MAX_RADIUS_MI = 60;

/** Centre and radius that cover every place in the sections, plus a pad for nearby rivers and cameras. */
export function circleAround(sections: AreaSection[]): { center: { lat: number; lng: number }; radiusMi: number } | null {
  const points = sections.flatMap((section) => section.places);
  if (points.length === 0) return null;
  const lat = points.reduce((sum, p) => sum + p.lat, 0) / points.length;
  const lng = points.reduce((sum, p) => sum + p.lng, 0) / points.length;
  const far = Math.max(...points.map((p) => milesBetween(lat, lng, p.lat, p.lng)));
  return {
    center: { lat: Math.round(lat * 1e4) / 1e4, lng: Math.round(lng * 1e4) / 1e4 },
    radiusMi: Math.min(AREA_MAX_RADIUS_MI, Math.ceil(far + AREA_PAD_MI)),
  };
}

function fromSections(label: string, sections: AreaSection[], gaugeRegions: string[], states: string[] = []): ResolvedArea {
  const circle = circleAround(sections);
  return { label, sections, gaugeRegions, states, center: circle?.center ?? null, radiusMi: circle?.radiusMi ?? null };
}

/**
 * Turns an area name into sections, states or a circle. Order: state, range alias, section title,
 * then a named point (a place, town or gauge) with a radius. Null when nothing matches.
 */
export function resolveArea(
  input: { area?: string; lat?: number; lng?: number; radiusMi?: number },
  sections: AreaSection[],
  points: AreaPoint[] = [],
): ResolvedArea | null {
  const radius = Math.min(AREA_MAX_RADIUS_MI, input.radiusMi ?? AREA_DEFAULT_RADIUS_MI);
  if (input.lat != null && input.lng != null) {
    return {
      label: `within ${radius} mi of ${input.lat.toFixed(3)}, ${input.lng.toFixed(3)}`,
      sections: [],
      gaugeRegions: [],
      states: [],
      center: { lat: input.lat, lng: input.lng },
      radiusMi: radius,
    };
  }
  const needle = normalizeSearchText(input.area ?? '');
  if (!needle) return null;

  for (const [code, name] of Object.entries(STATE_NAMES)) {
    if (needle === code || needle === name || needle === `${name} state`) {
      const inState = sections.filter((s) => s.state === code);
      return fromSections(inState[0]?.stateName ?? name, inState, STATE_GAUGE_REGIONS[code] ?? [], [code]);
    }
  }

  for (const alias of RANGE_ALIASES) {
    if (alias.pattern.test(needle)) {
      const hit = sections.filter(alias.section);
      if (hit.length > 0) return fromSections(alias.label, hit, alias.gaugeRegions);
    }
  }

  const bySection = sections.filter((s) => {
    const title = normalizeSearchText(s.title);
    const id = normalizeSearchText(s.id);
    return title === needle || id === needle || title.includes(needle) || (needle.length >= 6 && needle.includes(title));
  });
  if (bySection.length > 0) {
    return fromSections(bySection.map((s) => s.title).join(', '), bySection, []);
  }

  const point =
    points.find((p) => normalizeSearchText(p.name) === needle) ??
    points.find((p) => normalizeSearchText(p.name).startsWith(needle)) ??
    points.find((p) => normalizeSearchText(p.name).includes(needle));
  if (point) {
    return {
      label: `within ${radius} mi of ${point.name}`,
      sections: [],
      gaugeRegions: [],
      states: [],
      center: { lat: point.lat, lng: point.lng },
      radiusMi: radius,
    };
  }
  return null;
}

/** True when a point sits inside the area's circle. */
export function inCircle(area: ResolvedArea, lat: number | null, lng: number | null): boolean {
  if (!area.center || area.radiusMi == null || lat == null || lng == null) return false;
  return milesBetween(area.center.lat, area.center.lng, lat, lng) <= area.radiusMi;
}

/** Miles from the area's centre, to one decimal, or null for a named range. */
export function milesFromCenter(area: ResolvedArea, lat: number | null, lng: number | null): number | null {
  if (!area.center || lat == null || lng == null) return null;
  return Math.round(milesBetween(area.center.lat, area.center.lng, lat, lng) * 10) / 10;
}

/** The area names Ask and MCP clients can use, for the not-found message. */
export function knownAreaNames(sections: AreaSection[]): string[] {
  return [...RANGE_ALIASES.map((a) => a.label), ...sections.map((s) => s.title), ...Object.values(STATE_NAMES)];
}

/** "9.4 mi away, 3,326 ft lower" or "on the summit": where a reading comes from, in words. */
export function stationWhere(link: { atPlace: boolean; distanceMi: number; stationLowerByFt: number | null }, tag?: string): string {
  if (link.atPlace) return 'on the summit';
  const gap =
    link.stationLowerByFt == null
      ? ''
      : `, ${Math.abs(Math.round(link.stationLowerByFt)).toLocaleString('en-US')} ft ${link.stationLowerByFt >= 0 ? 'lower' : 'higher'}`;
  const onMountain = tag === 'Mountainside' && link.distanceMi <= 3 ? 'on the mountainside, ' : '';
  return `${onMountain}${link.distanceMi} mi from the summit${gap}`;
}

/** Largest number in an NWS wind text such as "N 35 to 38 mph". */
export function windNumber(text: string | null | undefined): number | null {
  if (!text) return null;
  const numbers = [...text.matchAll(/\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));
  return numbers.length ? Math.max(...numbers) : null;
}
