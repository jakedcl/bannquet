import type { MountainWfo } from '@/lib/mountain-weather/nws-office';

/** Any curated place with a map center and optional NWS office for radar maps. */
export type PlaceMapPoint = {
  id: string;
  label: string;
  lat: number;
  lng: number;
  office: MountainWfo | null;
  /** Lowercase state code when known (for official map bundle). */
  state?: string | null;
  href?: string | null;
};