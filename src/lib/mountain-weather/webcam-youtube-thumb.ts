import { nwsApiFetch } from '@/lib/nws-api-fetch';

const UA = 'Bannquet-Weather-App (admin@bannquet.com)';
export const YOUTUBE_PLACEHOLDER_MAX_BYTES = 4_500;

export function youtubeThumbnailCandidates(videoId: string): string[] {
  return [
    `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`,
    `https://i.ytimg.com/vi/${videoId}/sddefault.jpg`,
    `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
  ];
}

/** True when YouTube serves a real thumbnail (not the tiny 120×90 placeholder). */
export async function youtubeHasPublicThumbnail(videoId: string): Promise<boolean> {
  return (await firstWorkingYouTubeThumb(videoId)) != null;
}

export async function firstWorkingYouTubeThumb(videoId: string): Promise<string | null> {
  for (const thumbUrl of youtubeThumbnailCandidates(videoId)) {
    try {
      const res = await nwsApiFetch(thumbUrl, { method: 'HEAD', headers: { 'User-Agent': UA }, cache: 'no-store' }, 8_000);
      if (!res.ok) continue;
      const len = res.headers.get('content-length');
      if (len != null && Number(len) <= YOUTUBE_PLACEHOLDER_MAX_BYTES) continue;
      return thumbUrl;
    } catch {
      continue;
    }
  }
  return null;
}