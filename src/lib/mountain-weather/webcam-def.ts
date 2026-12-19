import type { SourceTerms } from '@/lib/mountain-weather/source-types';

export type WebcamKind = 'measured' | 'manual';
export type WebcamPresentation = 'link' | 'embed-mp4' | 'embed-image' | 'embed-iframe';

/** Full webcam record (runtime: Postgres `catalog_webcams`; import: `webcams.json`). */
export type WebcamDef = {
  id: string;
  name: string;
  operator: string;
  hostCredit: string | null;
  terms: SourceTerms;
  termsNote: string | null;
  presentation: WebcamPresentation;
  viewUrl: string;
  embedUrl: string | null;
  stillUrl: string | null;
  stillCredit: string | null;
  sourceId: string | null;
  kind: WebcamKind;
  state: string;
  elevationFt: number | null;
  about: string;
  lat: number | null;
  lon: number | null;
  placeIds: string[];
  excludePlaceIds: string[];
  dynamic: boolean;
  catalogOnly?: boolean;
  onDemand?: boolean;
  stationIds: string[];
};