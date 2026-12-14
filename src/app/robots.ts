import type { MetadataRoute } from 'next';

/**
 * Crawlers that only build SEO or ad-tech indexes. They send no readers here and walked the pin, route and photo
 * pages all day, each visit waking the database. Search engines and AI assistants are left alone (that is Jake's call).
 * Cloudflare adds its own content-signal block ahead of this file.
 */
const SCRAPER_AGENTS = ['PetalBot', 'SemrushBot', 'AhrefsBot', 'MJ12bot', 'DotBot', 'BLEXBot', 'DataForSeoBot'];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: SCRAPER_AGENTS, disallow: '/' },
      { userAgent: 'Bingbot', allow: '/', crawlDelay: 10 },
      { userAgent: '*', allow: '/' },
    ],
    sitemap: 'https://www.bannquet.com/sitemap.xml',
  };
}
