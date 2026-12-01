import { webcamsForPlaceWithPoint } from '@/lib/mountain-weather/place-webcams';
import { findWebcam, webcams, type WebcamDef, type WebcamKind, type WebcamPresentation } from '@/lib/mountain-weather/webcam-registry';
import type { SourceTerms } from '@/lib/mountain-weather/source-types';

export type { WebcamDef, WebcamKind, WebcamPresentation };
export { findWebcam, webcams };

export function webcamsForPlace(placeId: string): WebcamDef[] {
  return webcamsForPlaceWithPoint(placeId);
}

export function webcamsForStation(stationId: string): WebcamDef[] {
  const key = stationId.toUpperCase();
  return webcams().filter((w) => w.stationIds.some((id) => id.toUpperCase() === key));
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