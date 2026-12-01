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
  sourceId: string | null;
  kind: WebcamKind;
  state: string;
  elevationFt: number | null;
  about: string;
  placeIds: string[];
  excludePlaceIds: string[];
  dynamic: boolean;
  stationIds: string[];
};

type RawEntry = Omit<WebcamDef, 'id' | 'termsNote' | 'embedUrl' | 'sourceId' | 'hostCredit' | 'excludePlaceIds' | 'dynamic'> & {
  termsNote?: string;
  embedUrl?: string;
  sourceId?: string;
  hostCredit?: string;
  excludePlaceIds?: string[];
  dynamic?: boolean;
};

const WEBCAMS: WebcamDef[] = Object.entries(raw.webcams as Record<string, RawEntry>).map(([id, entry]) => ({
  id,
  ...entry,
  hostCredit: entry.hostCredit ?? null,
  termsNote: entry.termsNote ?? null,
  embedUrl: entry.embedUrl ?? null,
  sourceId: entry.sourceId ?? null,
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