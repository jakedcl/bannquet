import { nwsApiFetch } from '@/lib/nws-api-fetch';

const UA = 'Bannquet-Weather-App (admin@bannquet.com)';
const MIN_REAL_JPEG_BYTES = 8_000;

/** True when a still/snapshot URL responds like a real JPEG (not a tiny placeholder). */
export async function imageUrlLooksLikeRealStill(url: string): Promise<boolean> {
  try {
    const res = await nwsApiFetch(url, { method: 'HEAD', headers: { 'User-Agent': UA }, cache: 'no-store' }, 8_000);
    if (!res.ok) return false;
    const len = res.headers.get('content-length');
    if (len != null && Number(len) < MIN_REAL_JPEG_BYTES) return false;
    return true;
  } catch {
    return false;
  }
}