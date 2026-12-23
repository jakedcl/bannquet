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

/** YouTube makes this size for every video; it is 4:3 with black bars that a 16:9 `object-cover` box crops off. */
export function youtubeStillUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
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