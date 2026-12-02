import type { MetadataRoute } from 'next';
import { publicSitemapPaths } from '@/lib/sitemap-routes';

const SITE = 'https://www.bannquet.com';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return publicSitemapPaths().map((path) => ({
    url: `${SITE}${path === '/' ? '' : path}`,
    lastModified: now,
    changeFrequency: path === '/' ? 'weekly' : 'monthly',
    priority: path === '/' ? 1 : path.startsWith('/weather') || path.startsWith('/map') ? 0.8 : 0.6,
  }));
}