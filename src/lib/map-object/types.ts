/** Shared map pin / line model for community, weather, fishing, and backcountry maps. */

export type MapObjectLocationKind = 'point' | 'line' | 'polygon' | 'none';

export type MapObjectOwner = {
  id: string;
  label: string;
};

export type MapObjectGeometry =
  | { kind: 'point'; lng: number; lat: number }
  | { kind: 'line'; coordinates: [number, number][] }
  | { kind: 'polygon'; coordinates: [number, number][][] }
  | { kind: 'none' };

export type MapObject = {
  id: string;
  type: string;
  name: string;
  locationKind: MapObjectLocationKind;
  geometry: MapObjectGeometry;
  parentPlaceId: string | null;
  source: string;
  link: string;
  status: string | null;
  linkOnly: boolean;
  updatedAt: string | null;
  owner?: MapObjectOwner;
  /** pins.source when set (e.g. adk-import). */
  pinImportSource?: string | null;
  /** Friendly label for import_type (Old adk pins sub-groups). */
  adkTypeLabel?: string | null;
};

export type MapLegendGroupId = string;

export type MapLegendToggle = {
  id: MapLegendGroupId;
  label: string;
  count: number;
  enabled: boolean;
};