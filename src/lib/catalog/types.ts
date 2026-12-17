/** Canonical catalog kinds for static entities (not live community rows). */
export type CatalogKind =
  | 'mountain'
  | 'peak'
  | 'weather_place'
  | 'weather_station'
  | 'webcam'
  | 'river_gauge'
  | 'tide_station'
  | 'freshwater_spot'
  | 'saltwater_spot'
  | 'place'
  | 'menu_page';

export type CatalogWhere = 'land' | 'water' | 'both';

export type CatalogItem = {
  /** Stable primary key, e.g. `weather_station:KMWN`. */
  id: string;
  slug: string | null;
  kind: CatalogKind;
  name: string;
  region: string | null;
  state: string | null;
  lat: number | null;
  lng: number | null;
  elevationFt: number | null;
  tags: string[];
  href: string;
  mapHref: string | null;
  sourceId: string | null;
  where: CatalogWhere | null;
  meta: Record<string, unknown>;
  /** Lowercase haystack for client filter and tsvector source. */
  searchText: string;
};

export type CatalogSort = 'name' | 'elevation' | 'state';

export type CatalogQuery = {
  q?: string;
  kinds?: CatalogKind[];
  state?: string;
  where?: string;
  tag?: string;
  list?: string;
  sort?: CatalogSort;
  limit?: number;
};