import raw from '../../../config/mountain-weather/webcams.json';
import type { SourceTerms } from '@/lib/mountain-weather/source-types';

export type WebcamKind = 'measured' | 'manual';
export type WebcamPresentation = 'link' | 'embed-mp4' | 'embed-image' | 'embed-iframe';

export type WebcamDef = {
  id: string;
  name: string;
  operator: string;
  /** When the Observatory page names a resort or partner that hosts the camera (not MWO itself). */
  hostCredit: string | null;
  terms: SourceTerms;
  termsNote: string | null;
  presentation: WebcamPresentation;
  viewUrl: string;
  embedUrl: string | null;
  /** When set, a cached reader may load embed content (today: Whiteface timelapse only). */
  sourceId: string | null;
  kind: WebcamKind;
  state: string;
  elevationFt: number | null;
  about: string;
  placeIds: string[];
  stationIds: string[];
};

type RawEntry = Omit<WebcamDef, 'id' | 'termsNote' | 'embedUrl' | 'sourceId' | 'hostCredit'> & {
  termsNote?: string;
  embedUrl?: string;
  sourceId?: string;
  hostCredit?: string;
};

const WEBCAMS: WebcamDef[] = Object.entries(raw.webcams as Record<string, RawEntry>).map(([id, entry]) => ({
  id,
  ...entry,
  hostCredit: entry.hostCredit ?? null,
  termsNote: entry.termsNote ?? null,
  embedUrl: entry.embedUrl ?? null,
  sourceId: entry.sourceId ?? null,
}));

const BY_ID = new Map(WEBCAMS.map((w) => [w.id, w]));

export function webcams(): WebcamDef[] {
  return WEBCAMS;
}

export function findWebcam(id: string): WebcamDef | null {
  return BY_ID.get(id) ?? null;
}

export function webcamsForPlace(placeId: string): WebcamDef[] {
  return WEBCAMS.filter((w) => w.placeIds.includes(placeId));
}

export function webcamsForStation(stationId: string): WebcamDef[] {
  const key = stationId.toUpperCase();
  return WEBCAMS.filter((w) => w.stationIds.some((id) => id.toUpperCase() === key));
}

export function webcamPagePath(id: string): string {
  return `/weather/webcams/${encodeURIComponent(id)}`;
}

/** Operator view and embed URLs from webcams.json (used by check-webcam-urls.mjs). */
export function webcamOperatorUrls(): Array<{ id: string; role: 'view' | 'embed'; url: string }> {
  return webcams().flatMap((webcam) => {
    const rows: Array<{ id: string; role: 'view' | 'embed'; url: string }> = [
      { id: webcam.id, role: 'view', url: webcam.viewUrl },
    ];
    if (webcam.embedUrl) rows.push({ id: webcam.id, role: 'embed', url: webcam.embedUrl });
    return rows;
  });
}

/** Plain label for terms badges on webcam pages. */
export function webcamTermsLabel(terms: SourceTerms): string {
  switch (terms) {
    case 'reuse-ok':
      return 'Reuse ok';
    case 'non-commercial':
      return 'Non-commercial';
    case 'link-only':
      return 'Link only';
    case 'ask-first':
      return 'Ask first';
    case 'key-needed':
      return 'Key needed';
    default:
      return terms;
  }
}