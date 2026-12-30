import Link from 'next/link';
import PageWrapper from '@/components/ui/PageWrapper';
import { Button } from '@/components/hub/Button';
import { getViewer } from '@/app/sign-in/actions';
import { viewerCanContribute } from '@/lib/membership';
import type { PostSummary } from '@/lib/feed-posts';
import { listPostsCached } from '@/lib/public-reads';
import { isDatabaseConfigured } from '@/db';
import { loadFailed } from '@/lib/load-error';
import { HubPage } from '@/components/hub/Page';
import { PostsBrowsePanel } from '@/components/posts/PostsBrowsePanel';
import { APPROVAL_WAIT } from '@/lib/membership';

export const metadata = { title: 'Posts' };

export const dynamic = 'force-dynamic';

export default async function PostsPage() {
  const viewer = await getViewer();
  let posts: PostSummary[] = [];
  let error: string | null = null;
  if (!isDatabaseConfigured()) {
    error = 'The site database is not reachable, so posts cannot load.';
  } else {
    try {
      posts = await listPostsCached();
    } catch (err) {
      error = loadFailed('posts list', err, 'Posts did not load. Try again in a minute.');
    }
  }
  const canAdd = viewerCanContribute(viewer);
  const waiting = viewer && !canAdd;

  return (
    <PageWrapper>
      <HubPage title="Posts" width="3xl" trailing={canAdd ? <Button href="/upload?kind=post" kind="yellow">+ New post</Button> : null}>
        {waiting ? <p className="t-body font-bold">{APPROVAL_WAIT}</p> : null}
        {!viewer ? <p className="t-body"><Link href="/sign-in" className="underline">Sign in</Link> to read member posts.</p> : null}
        {error ? <p className="t-body font-bold">{error}</p> : posts.length === 0 ? <p className="t-body">No posts yet.</p> : (
          <PostsBrowsePanel posts={posts} />
        )}
      </HubPage>
    </PageWrapper>
  );
}
