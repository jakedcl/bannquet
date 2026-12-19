import { listPostsCached } from '@/lib/public-reads';
import type { CommandSearchItem } from '@/lib/command-search';

function postByline(authorName: string | null, authorHandle: string | null): string {
  if (authorName && authorHandle) return `${authorName} · @${authorHandle}`;
  return authorName ?? (authorHandle ? `@${authorHandle}` : 'Member post');
}

/** Posts are member-only; merge at request time for signed-in viewers only. */
export async function loadCommandSearchMemberItems(): Promise<CommandSearchItem[]> {
  const posts = await listPostsCached();
  return posts.map((post) => ({
    id: `post:${post.id}`,
    title: post.title,
    subtitle: postByline(post.authorName, post.authorHandle),
    category: 'community' as const,
    href: `/posts/${post.id}`,
    mapHref: null,
  }));
}