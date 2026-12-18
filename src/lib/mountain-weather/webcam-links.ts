import { webcams } from '@/lib/mountain-weather/webcam-registry';

/** Path to a webcam detail page (config ids only; safe for client map objects). */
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