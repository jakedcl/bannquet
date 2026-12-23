/** Older than this, a "latest" picture is a camera that stopped, not a live view. */
export const STALE_STILL_MS = 3 * 24 * 60 * 60 * 1000;

export type StillCheck = { state: 'up' | 'down' | 'unknown'; reason: string | null };

/**
 * Judge a still from its response headers. Hosts often answer 200 for a dead camera: with a months-old
 * file, a PNG "camera offline" card in place of the JPEG (Brownrice, WetMet), or Twitch's 404 picture.
 */
export function judgeStillResponse(
  res: { status: number; url: string; contentType: string | null; lastModified: string | null },
  now = Date.now(),
): StillCheck {
  if (res.status === 404 || res.status === 410) return { state: 'down', reason: `still HTTP ${res.status}` };
  if (res.status < 200 || res.status >= 300) return { state: 'unknown', reason: `still HTTP ${res.status}` };
  if (res.contentType && !res.contentType.startsWith('image/')) return { state: 'unknown', reason: 'still-not-image' };
  const offlineCard = /\/\/[^/]*(brownrice\.com|wetmet\.net)\//.test(res.url) && res.contentType?.startsWith('image/png');
  if (offlineCard || res.url.includes('/404_preview')) return { state: 'down', reason: 'camera-offline' };
  const modified = res.lastModified ? Date.parse(res.lastModified) : NaN;
  if (now - modified > STALE_STILL_MS) return { state: 'down', reason: 'stale-image' };
  return { state: 'up', reason: null };
}
