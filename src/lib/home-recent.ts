import { sql } from 'drizzle-orm';
import { unstable_cache } from 'next/cache';
import { getDb, isDatabaseConfigured } from '@/db';
import { listGalleryPhotos, type GalleryPhoto } from '@/lib/gallery';
import type { PostSummary } from '@/lib/feed-posts';
import { MAP_TAG } from '@/lib/posts';

export type HomeRecent = { photos: GalleryPhoto[]; posts: PostSummary[] };

const EMPTY: HomeRecent = { photos: [], posts: [] };
const RECENT_POSTS = 4;

async function selectRecentPosts(): Promise<PostSummary[]> {
  const result = await getDb().execute(sql`
    select p.id::text as id, p.title, p.created_at::text as created_at, p.created_by,
      coalesce(nullif(u.display_name, ''), nullif(u.handle, ''), 'Friend') as author_name,
      u.handle as author_handle
    from posts p
    left join users u on u.id = p.created_by
    order by p.created_at desc
    limit ${RECENT_POSTS}
  `);
  const rows = (Array.isArray(result) ? result : ((result as { rows?: unknown[] }).rows ?? [])) as Record<string, unknown>[];
  return rows.flatMap((row) =>
    row.id
      ? [{
          id: String(row.id),
          title: row.title ? String(row.title) : 'Post',
          createdAt: row.created_at ? String(row.created_at) : '',
          authorId: row.created_by ? String(row.created_by) : null,
          authorName: row.author_name ? String(row.author_name) : null,
          authorHandle: row.author_handle ? String(row.author_handle) : null,
        }]
      : [],
  );
}

/**
 * Home reads the newest photos and posts every 12 hours at most, however many people (or crawlers or uptime
 * monitors) visit. Neon's free plan only suspends the database after 5 idle minutes and caps compute at 100 CU-hours
 * a month, so a 10-minute refresh kept it awake around the clock. New posts, photos, pins and routes call
 * bumpMapCache() (MAP_TAG), and 'home-photos' is the manual handle, so fresh content still shows at once.
 * A failed read is not cached.
 */
export const HOME_RECENT_SECONDS = 12 * 60 * 60;

const readRecent = unstable_cache(
  async (): Promise<HomeRecent> => {
    const [gallery, posts] = await Promise.all([listGalleryPhotos({ handle: null, before: null }), selectRecentPosts()]);
    return { photos: gallery.photos.slice(0, 12), posts };
  },
  ['home-recent-v2'],
  { revalidate: HOME_RECENT_SECONDS, tags: ['home-photos', MAP_TAG] },
);

/** Empty without a database or when the read fails. */
export async function loadHomeRecent(): Promise<HomeRecent> {
  if (!isDatabaseConfigured()) return EMPTY;
  try {
    return await readRecent();
  } catch {
    return EMPTY;
  }
}
