export type IndexItemType =
  | 'place'
  | 'station'
  | 'webcam'
  | 'alert'
  | 'map_image'
  | 'community';

export type IndexItemDomain = 'mountain' | 'freshwater' | 'saltwater' | 'weather' | 'community';

export interface SearchIndexCard {
  id: string;
  type: IndexItemType;
  title: string;
  subtitle?: string;
  domain?: IndexItemDomain;
  state?: string;
  badge?: string;
  href: string;
  coords?: { lat: number; lon: number };
  keywords?: string[];
  /** When set, command palette and map search can jump to this map view. */
  mapHref?: string | null;
  /** NWS severity for weather alerts. */
  severity?: string | null;
  /** Latest still for webcams when published. */
  imageUrl?: string | null;
}

export type SearchIndexFilter = 'all' | IndexItemType;

export const SEARCH_INDEX_TYPE_ORDER: readonly IndexItemType[] = [
  'place',
  'station',
  'webcam',
  'alert',
  'map_image',
  'community',
] as const;

export const SEARCH_INDEX_TYPE_LABELS: Record<IndexItemType, string> = {
  place: 'Places',
  station: 'Stations',
  webcam: 'Webcams',
  alert: 'Alerts',
  map_image: 'Maps',
  community: 'Community',
};