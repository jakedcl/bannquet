import { webcamsFromFiles } from '@/lib/mountain-weather/webcams-from-files';

/** Path to a webcam detail page (config ids only; safe for client map objects). */
export function webcamPagePath(id: string): string {
  return `/weather/webcams/${encodeURIComponent(id)}`;
}

export function webcamIdFromPagePath(href: string | null | undefined): string | null {
  if (!href) return null;
  const match = /^\/weather\/webcams\/([^/?#]+)/.exec(href);
  return match ? decodeURIComponent(match[1]!) : null;
}

/** Operator view and embed URLs from webcams.json (used by check-webcam-urls.mjs). */
export function webcamOperatorUrls(): Array<{ id: string; role: 'view' | 'embed'; url: string }> {
  return webcamsFromFiles().flatMap((webcam) => {
    const rows: Array<{ id: string; role: 'view' | 'embed'; url: string }> = [
      { id: webcam.id, role: 'view', url: webcam.viewUrl },
    ];
    if (webcam.embedUrl) rows.push({ id: webcam.id, role: 'embed', url: webcam.embedUrl });
    return rows;
  });
}