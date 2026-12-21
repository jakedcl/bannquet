import Link from 'next/link';
import { ListGroup, ListRow } from '@/components/hub/ListRow';
import { Switcher } from '@/components/hub/Switcher';
import { Notice } from '@/components/hub/Notice';
import { loadCommunityFeedStream, type CommunityFeedItem } from '@/lib/community/feed-stream';
import { communityFeedFilterHref } from '@/lib/community/hub-paths';
import type { CommunityFeedFilter } from '@/lib/community/hub-query';

const KIND_LABEL: Record<CommunityFeedItem['kind'], string> = {
  post: 'Post',
  photo: 'Photo',
  pin: 'Pin',
  route: 'Route',
};

function formatWhen(iso: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export async function CommunityFeedPanel({ filter }: { filter: CommunityFeedFilter }) {
  const items = await loadCommunityFeedStream();
  const filtered =
    filter === 'all'
      ? items
      : items.filter((item) => (filter === 'posts' ? item.kind === 'post' : item.kind === filter.slice(0, -1)));

  return (
    <div className="space-y-4">
      <Switcher
        label="Feed filter"
        value={filter}
        items={[
          { id: 'all', label: 'All', href: communityFeedFilterHref('all'), icon: 'grid' },
          { id: 'posts', label: 'Posts', href: communityFeedFilterHref('posts'), icon: 'post' },
          { id: 'photos', label: 'Photos', href: communityFeedFilterHref('photos'), icon: 'photo' },
          { id: 'pins', label: 'Pins', href: communityFeedFilterHref('pins'), icon: 'pin' },
          { id: 'routes', label: 'Routes', href: communityFeedFilterHref('routes'), icon: 'route' },
        ]}
      />
      {filtered.length === 0 ? (
        <Notice>Nothing in this feed yet.</Notice>
      ) : (
        <ListGroup bare>
          {filtered.map((item) => (
            <ListRow
              key={`${item.kind}-${item.id}`}
              href={item.href}
              title={item.title}
              subtitle={[KIND_LABEL[item.kind], item.who, formatWhen(item.when)].filter(Boolean).join(' · ')}
            />
          ))}
        </ListGroup>
      )}
      <p className="text-xs text-ink-2">
        Deep links:{' '}
        <Link href="/posts" className="underline">Posts</Link>
        {' · '}
        <Link href="/photos" className="underline">Photos</Link>
        {' · '}
        <Link href="/pins" className="underline">Pins</Link>
        {' · '}
        <Link href="/routes" className="underline">Routes</Link>
      </p>
    </div>
  );
}