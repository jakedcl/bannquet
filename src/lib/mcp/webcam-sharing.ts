import type { WebcamDef } from '@/lib/mountain-weather/webcam-def';
import { webcamCardStillUrl } from '@/lib/mountain-weather/webcam-preview';
import { bannquetUrl } from '@/lib/mcp/links';

export type WebcamShareView = {
  view: 'still' | 'link';
  stillUrl?: string;
};

/**
 * Stills go out only when the camera's terms allow reuse and the camera is not
 * link-only. Ask-first, link-only, and any other terms stay a link. Embed URLs
 * never leave this helper.
 */
export function webcamShareView(webcam: Pick<WebcamDef, 'terms' | 'presentation' | 'stillUrl' | 'embedUrl'>): WebcamShareView {
  if (webcam.terms !== 'reuse-ok' || webcam.presentation === 'link') {
    return { view: 'link' };
  }
  const still = webcamCardStillUrl(webcam as WebcamDef);
  if (!still) return { view: 'link' };
  const stillUrl = still.startsWith('/') ? bannquetUrl(still) : still;
  return { view: 'still', stillUrl };
}
