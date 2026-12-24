/**
 * Parse `config/mountain-weather/webcams.json` — import scripts, config audits, and tests that validate JSON only.
 * Runtime must read `catalog_webcams` via `webcamCatalog()`.
 */
import raw from '../../../config/mountain-weather/webcams.json';
import type { WebcamDef } from '@/lib/mountain-weather/webcam-def';

type RawEntry = Omit<
  WebcamDef,
  'id' | 'termsNote' | 'embedUrl' | 'sourceId' | 'hostCredit' | 'stillUrl' | 'stillCredit' | 'excludePlaceIds' | 'dynamic' | 'lat' | 'lon'
> & {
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

const FROM_FILES: WebcamDef[] = Object.entries(raw.webcams as Record<string, RawEntry>).map(([id, entry]) => ({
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

const BY_ID = new Map(FROM_FILES.map((w) => [w.id, w]));

export function webcamsFromFiles(): WebcamDef[] {
  return FROM_FILES;
}

export function findWebcamInFiles(id: string): WebcamDef | null {
  return BY_ID.get(id) ?? null;
}

/** Operator view and embed URLs from webcams.json (offline URL checks and config tests). */
export function webcamOperatorUrls(): Array<{ id: string; role: 'view' | 'embed'; url: string }> {
  return FROM_FILES.flatMap((webcam) => {
    const rows: Array<{ id: string; role: 'view' | 'embed'; url: string }> = [
      { id: webcam.id, role: 'view', url: webcam.viewUrl },
    ];
    if (webcam.embedUrl) rows.push({ id: webcam.id, role: 'embed', url: webcam.embedUrl });
    return rows;
  });
}