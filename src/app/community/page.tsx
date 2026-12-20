import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import PageWrapper from '@/components/ui/PageWrapper';
import { HubPage } from '@/components/hub/Page';
import { Button } from '@/components/hub/Button';
import { DirectoryAsyncFallback } from '@/components/hub/DirectoryAsync';
import { CommunityHubSwitcher } from '@/components/community/CommunityHubSwitcher';
import { CommunityFeedPanel } from '@/components/community/CommunityFeedPanel';
import { ListGroup, ListRow } from '@/components/hub/ListRow';
import { Card } from '@/components/hub/Card';
import { getViewer } from '@/app/sign-in/actions';
import { parseCommunityFeedFilter, parseCommunityTab } from '@/lib/community/hub-query';
import { communityTabHref } from '@/lib/community/hub-paths';
import { settingsHref } from '@/lib/sections';
import { listMembersCached } from '@/lib/public-reads';
import { viewerCanContribute } from '@/lib/membership';
import { Avatar } from '@/components/hub/Avatar';

export const metadata = { title: 'Community' };

export const dynamic = 'force-dynamic';

export default async function CommunityPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const tab = parseCommunityTab(params.tab);
  if (tab === 'map') redirect(communityTabHref('map'));
  if (tab === 'peak-finder') redirect(communityTabHref('peak-finder'));

  const filter = parseCommunityFeedFilter(params.filter);
  const viewer = await getViewer();
  const canUpload = viewerCanContribute(viewer);

  const headerActions = (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {viewer ? (
        <>
          <Link href={settingsHref(viewer)} className="flex items-center gap-2 no-underline" aria-label="Your profile">
            <Avatar name={viewer.displayName ?? viewer.handle ?? '?'} src={viewer.avatarUrl ?? null} size={36} />
            <span className="hidden text-xs font-bold sm:inline">Profile</span>
          </Link>
          {canUpload ? (
            <Button href="/upload" kind="yellow">
              + Upload
            </Button>
          ) : null}
          <Link href="/account" className="flex min-h-11 min-w-11 items-center justify-center rounded-control" aria-label="Settings">
            <span className="sr-only">Settings</span>
            ⚙
          </Link>
        </>
      ) : (
        <Button href="/sign-in" kind="yellow">
          Sign in
        </Button>
      )}
    </div>
  );

  return (
    <PageWrapper className="hub">
      <HubPage
        title="Community"
        subtitle="Posts, photos, pins, routes, and members from the crew."
        width="3xl"
        trailing={headerActions}
      >
        <CommunityHubSwitcher value={tab} />

        {tab === 'feed' ? (
          <Suspense fallback={<DirectoryAsyncFallback label="Feed" />}>
            <CommunityFeedPanel filter={filter} />
          </Suspense>
        ) : null}

        {tab === 'members' ? (
          <Suspense fallback={<DirectoryAsyncFallback label="Members" />}>
            <MembersPanel />
          </Suspense>
        ) : null}
      </HubPage>
    </PageWrapper>
  );
}

async function MembersPanel() {
  const members = await listMembersCached();
  return (
    <Card padded={false}>
      <ListGroup bare>
        {members.map((member) => (
          <ListRow
            key={member.id}
            href={member.handle ? `/user/${member.handle}` : '/members'}
            title={member.name}
            subtitle={member.handle ? `@${member.handle}` : undefined}
          />
        ))}
      </ListGroup>
    </Card>
  );
}