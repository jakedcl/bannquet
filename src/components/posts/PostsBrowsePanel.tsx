'use client';

import { useMemo, useState } from 'react';
import { UnifiedFilterBar } from '@/components/catalog/UnifiedFilterBar';
import { Card } from '@/components/hub/Card';
import { ListGroup, ListRow } from '@/components/hub/ListRow';
import type { PostSummary } from '@/lib/feed-posts';

function formatWhen(value: string): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function byline(post: PostSummary): string {
  const when = formatWhen(post.createdAt);
  const who = post.authorHandle ? `@${post.authorHandle}` : post.authorName ?? '';
  if (who && when) return `${who} · ${when}`;
  return who || when;
}

export function PostsBrowsePanel({ posts }: { posts: PostSummary[] }) {
  const [query, setQuery] = useState('');

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return posts;
    return posts.filter((post) => {
      const hay = `${post.title} ${post.authorName ?? ''} ${post.authorHandle ?? ''}`.toLowerCase();
      return hay.includes(needle);
    });
  }, [posts, query]);

  return (
    <Card padded={false} className="directory-panel">
      <div className="border-b border-hairline p-2 sm:p-3">
        <UnifiedFilterBar
          query={query}
          onQueryChange={setQuery}
          searchPlaceholder="Title or author"
          shown={shown.length}
          total={posts.length}
        />
      </div>
      <ListGroup bare>
        {shown.map((post) => (
          <ListRow key={post.id} href={`/posts/${post.id}`} title={post.title} subtitle={byline(post)} />
        ))}
      </ListGroup>
      {shown.length === 0 ? <p className="p-4 text-sm">Nothing matches.</p> : null}
    </Card>
  );
}