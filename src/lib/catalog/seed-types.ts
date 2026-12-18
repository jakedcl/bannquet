import type { CatalogItem } from '@/lib/catalog/types';
import type { PlaceKind } from '@/lib/places-directory';

export type CatalogSeedPlace = {
  id: string;
  name: string;
  lat: number | null;
  lng: number | null;
  elevationFt: number | null;
  state: string | null;
  region: string | null;
  terrain: string | null;
};

export type CatalogSeedPoi = {
  placeId: string;
  kind: PlaceKind;
  sectionId: string;
  sectionTitle: string;
  href: string;
  state: string;
  stateName: string;
  lists: string[];
  peakHref: string | null;
  hasForecast: boolean;
  isBase: boolean;
  displayName: string | null;
};

export type CatalogSeedMountainPeak = {
  mountainPlaceId: string;
  peakSlug: string;
  listId: string;
  listShort: string;
  listName: string;
};

export type CatalogSeedEntry = CatalogItem & {
  placeId: string | null;
};

export type CatalogSeedBundle = {
  places: CatalogSeedPlace[];
  entries: CatalogSeedEntry[];
  poi: CatalogSeedPoi[];
  mountainPeaks: CatalogSeedMountainPeak[];
};