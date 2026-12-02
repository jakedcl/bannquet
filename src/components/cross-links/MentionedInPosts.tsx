import { Card } from '@/components/hub/Card';
import { ListGroup, ListRow } from '@/components/hub/ListRow';
import type { PostMentionSummary } from '@/lib/post-attachments';

function formatWhen(value: string): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function byline(post: PostMentionSummary): string {
  const when = formatWhen(post.createdAt);
  const who = post.authorHandle ? `@${post.authorHandle}` : post.authorName ?? '';
  if (who && when) return `${who} · ${when}`;
  return who || when;
}

export function MentionedInPosts({ posts }: { posts: PostMentionSummary[] }) {
  if (posts.length === 0) return null;
  return (
    <Card title="Mentioned in" padded={false}>
      <ListGroup bare>
        {posts.map((post) => (
          <ListRow
            key={post.id}
            href={`/posts/${post.id}`}
            title={post.title}
            subtitle={byline(post)}
          />
        ))}
      </ListGroup>
    </Card>
  );
}