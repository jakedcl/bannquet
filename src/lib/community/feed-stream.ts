import { unstable_cache } from 'next/cache';
import { isDatabaseConfigured } from '@/db';
import { listPostsCached, listGalleryCached } from '@/lib/public-reads';
import { listCommunityPins, listCommunityRoutes } from '@/lib/community-lists';
import { MAP_TAG } from '@/lib/posts';

export type CommunityFeedItem =
  | { kind: 'post'; id: string; title: string; href: string; when: string; who: string }
  | { kind: 'photo'; id: string; title: string; href: string; when: string; who: string }
  | { kind: 'pin'; id: string; title: string; href: string; when: string; who: string }
  | { kind: 'route'; id: string; title: string; href: string; when: string; who: string };

const SLICE = 40;

const readFeed = unstable_cache(
  async (): Promise<CommunityFeedItem[]> => {
    const [posts, gallery, pins, routes] = await Promise.all([
      listPostsCached(),
      listGalleryCached({ handle: null, before: null }),
      listCommunityPins(),
      listCommunityRoutes(),
    ]);
    const items: CommunityFeedItem[] = [];
    for (const post of posts.slice(0, SLICE)) {
      items.push({
        kind: 'post',
        id: post.id,
        title: post.title,
        href: `/posts/${post.id}`,
        when: post.createdAt,
        who: post.authorHandle ? `@${post.authorHandle}` : (post.authorName ?? 'Friend'),
      });
    }
    for (const photo of gallery.photos.slice(0, SLICE)) {
      items.push({
        kind: 'photo',
        id: photo.id,
        title: photo.caption?.trim() || 'Photo',
        href: `/photos/${photo.id}`,
        when: '',
        who: 'Photo',
      });
    }
    for (const pin of pins.slice(0, SLICE)) {
      items.push({
        kind: 'pin',
        id: pin.id,
        title: pin.title,
        href: `/pins/${pin.id}`,
        when: '',
        who: pin.handle ? `@${pin.handle}` : pin.who,
      });
    }
    for (const route of routes.slice(0, SLICE)) {
      items.push({
        kind: 'route',
        id: route.id,
        title: route.name,
        href: `/routes/${route.id}`,
        when: route.date ?? '',
        who: route.handle ? `@${route.handle}` : route.who,
      });
    }
    items.sort((a, b) => (Date.parse(b.when) || 0) - (Date.parse(a.when) || 0));
    return items.slice(0, 80);
  },
  ['community-feed-stream-v1'],
  { tags: [MAP_TAG], revalidate: 12 * 60 * 60 },
);

export async function loadCommunityFeedStream(): Promise<CommunityFeedItem[]> {
  if (!isDatabaseConfigured()) return [];
  try {
    return await readFeed();
  } catch {
    return [];
  }
}