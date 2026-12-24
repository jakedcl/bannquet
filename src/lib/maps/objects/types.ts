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
  /** Live reading text for a station pin (from lazy observations); not used for legend matching. */
  liveDetail?: string | null;
  /** Challenge list shorts for a paired mountain place popup (ADK 46, NH 48, …). */
  challengeLists?: string[];
  linkOnly: boolean;
  updatedAt: string | null;
  owner?: MapObjectOwner;
};

export type MapLegendGroupId = string;

export type MapLegendToggle = {
  id: MapLegendGroupId;
  label: string;
  count: number;
  enabled: boolean;
};