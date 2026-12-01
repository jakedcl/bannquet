import { nwsApiFetch } from '@/lib/nws-api-fetch';

export type HeadImageMeta = {
  ok: boolean;
  status: number;
  lastModified: string | null;
};

export async function headImageMeta(url: string, timeoutMs = 12_000): Promise<HeadImageMeta> {
  try {
    const res = await nwsApiFetch(url, { method: 'HEAD', next: { revalidate: 0 } }, timeoutMs);
    const lm = res.headers.get('last-modified');
    const parsed =
      lm != null ? (() => { const d = new Date(lm); return Number.isNaN(d.getTime()) ? null : d.toISOString(); })() : null;
    return { ok: res.ok, status: res.status, lastModified: parsed };
  } catch {
    return { ok: false, status: 0, lastModified: null };
  }
}

export async function pickNewestImageUrl(urls: string[]): Promise<{ url: string; lastModified: string | null; ok: boolean }> {
  const metas = await Promise.all(urls.map(async (url) => ({ url, meta: await headImageMeta(url) })));
  const okOnes = metas.filter((row) => row.meta.ok);
  if (!okOnes.length) return { url: urls[0] ?? '', lastModified: null, ok: false };
  okOnes.sort((a, b) => {
    const at = a.meta.lastModified ? Date.parse(a.meta.lastModified) : 0;
    const bt = b.meta.lastModified ? Date.parse(b.meta.lastModified) : 0;
    return bt - at;
  });
  const best = okOnes[0];
  return { url: best.url, lastModified: best.meta.lastModified, ok: true };
}