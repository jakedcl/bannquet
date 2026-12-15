import type { NavLink } from '@/lib/sections';
import type { MapPresetId } from '@/lib/maps/map-presets';

export type MapTypeId = 'community' | 'weather' | 'fishing' | 'backcountry';

export type MapBaseMode = 'topo' | 'satellite' | 'hybrid';

export type MapType = {
  id: MapTypeId;
  label: string;
  href: `/${string}`;
  blurb: string;
  defaultBase: MapBaseMode;
  /** Deep-link query keys this map type accepts (empty = none). */
  deepLinkParams: readonly string[];
};

export const MAP_TYPES: readonly MapType[] = [
  {
    id: 'community',
    label: 'Community',
    href: '/map/community',
    blurb: 'Pins, routes, photos, and posts from the crew.',
    defaultBase: 'topo',
    deepLinkParams: ['pin', 'track', 'photo', 'post', 'lng', 'lat', 'zoom', 'basemap'],
  },
  {
    id: 'weather',
    label: 'Weather',
    href: '/map/weather',
    blurb: 'Stations, radar, snow, and other live Northeast weather layers.',
    defaultBase: 'topo',
    deepLinkParams: ['lng', 'lat', 'zoom'],
  },
  {
    id: 'fishing',
    label: 'Fishing',
    href: '/map/fishing',
    blurb: 'Stocking, access, parking, and state fishing layers with source notes.',
    defaultBase: 'topo',
    deepLinkParams: ['lng', 'lat', 'zoom'],
  },
  {
    id: 'backcountry',
    label: 'Backcountry',
    href: '/map/backcountry',
    blurb: 'Trails, lean-tos, public land, and other backcountry layers.',
    defaultBase: 'topo',
    deepLinkParams: ['lng', 'lat', 'zoom'],
  },
] as const;

export const MAP_TYPE_BY_ID: Record<MapTypeId, MapType> = Object.fromEntries(
  MAP_TYPES.map((type) => [type.id, type]),
) as Record<MapTypeId, MapType>;

export const MAP_HUB_HREF = '/map';

/** Interactive Northeast weather map (single href for nav and hubs). */
export const WEATHER_INTERACTIVE_MAP_HREF = '/map?preset=weather';

export const MAP_PRESET_LINKS: { id: MapPresetId; label: string; href: string }[] = [
  { id: 'hike', label: 'Hike', href: '/map?preset=hike' },
  { id: 'fish', label: 'Fish', href: '/map?preset=fish' },
  { id: 'weather', label: 'Weather', href: '/map?preset=weather' },
  { id: 'community', label: 'Community', href: '/map?preset=community' },
];

export const MAP_MENU_LINKS: NavLink[] = [
  { href: MAP_HUB_HREF, label: 'Map' },
  ...MAP_PRESET_LINKS.map((preset) => ({ href: preset.href, label: preset.label })),
];

export function mapTypeForPath(pathname: string): MapType | null {
  return MAP_TYPES.find((type) => pathname === type.href) ?? null;
}

export function mapPageTitle(type: MapTypeId): string {
  const row = MAP_TYPE_BY_ID[type];
  return type === 'community' ? 'Community map' : `${row.label} map`;
}