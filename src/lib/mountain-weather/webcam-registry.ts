import raw from '../../../config/mountain-weather/webcams.json';
import type { SourceTerms } from '@/lib/mountain-weather/source-types';

export type WebcamKind = 'measured' | 'manual';
export type WebcamPresentation = 'link' | 'embed-mp4' | 'embed-image' | 'embed-iframe';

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
  /** Public latest-still URL when one is published (YouTube maxres or IPCamLive snapshot). */
  stillUrl: string | null;
  /** Relay that publishes the still (operator remains the source). */
  stillCredit: string | null;
  sourceId: string | null;
  kind: WebcamKind;
  state: string;
  elevationFt: number | null;
  about: string;
  /** Config pin when the cam has no stationIds location (WGS84; JSON field is `lon`). */
  lat: number | null;
  lon: number | null;
  placeIds: string[];
  excludePlaceIds: string[];
  dynamic: boolean;
  /** Standalone directory camera outside the curated place/station catalog. */
  catalogOnly?: boolean;
  /** Initialize the operator player only after a viewer requests it. */
  onDemand?: boolean;
  stationIds: string[];
};

type RawEntry = Omit<WebcamDef, 'id' | 'termsNote' | 'embedUrl' | 'sourceId' | 'hostCredit' | 'stillUrl' | 'stillCredit' | 'excludePlaceIds' | 'dynamic' | 'lat' | 'lon'> & {
  lat?: number;
  lon?: number;
  termsNote?: string;
  embedUrl?: string;
  sourceId?: string;
  hostCredit?: string;
  stillUrl?: string;
  stillCredit?: string;
  excludePlaceIds?: string[];
  dynamic?: boolean;
};

const WEBCAMS: WebcamDef[] = Object.entries(raw.webcams as Record<string, RawEntry>).map(([id, entry]) => ({
  id,
  ...entry,
  lat: entry.lat ?? null,
  lon: entry.lon ?? null,
  hostCredit: entry.hostCredit ?? null,
  termsNote: entry.termsNote ?? null,
  embedUrl: entry.embedUrl ?? null,
  sourceId: entry.sourceId ?? null,
  stillUrl: entry.stillUrl ?? null,
  stillCredit: entry.stillCredit ?? null,
  excludePlaceIds: entry.excludePlaceIds ?? [],
  dynamic: entry.dynamic ?? true,
}));

const BY_ID = new Map(WEBCAMS.map((w) => [w.id, w]));

export function webcams(): WebcamDef[] {
  return WEBCAMS;
}

export function findWebcam(id: string): WebcamDef | null {
  return BY_ID.get(id) ?? null;
}