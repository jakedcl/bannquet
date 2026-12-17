import Link from 'next/link';
import PageWrapper from '@/components/ui/PageWrapper';
import { Avatar } from '@/components/hub/Avatar';
import { Card } from '@/components/hub/Card';
import { ListGroup, ListRow } from '@/components/hub/ListRow';
import { PageHero } from '@/components/hub/PageHero';
import { getViewer } from '@/app/sign-in/actions';

export const metadata = { title: 'Community' };

export const dynamic = 'force-dynamic';

/** The Community section menu. Like Weather, Maps and Fishing: rows with subtitles, no live panels and no database reads. */
export default async function CommunityPage() {
  const viewer = await getViewer();

  // The avatar button opens the viewer's profile (settings, edit profile, log out).
  const profileHref = viewer ? (viewer.handle ? `/user/${viewer.handle}` : '/account') : null;

  return (
    <PageWrapper className="hub">
      <PageHero
        photo
        title="Community"
        subtitle="Posts, members, photos, pins, routes and peaks from the crew."
        trailing={
          profileHref && viewer ? (
            <Link href={profileHref} className="flex flex-col items-center gap-0.5 no-underline" aria-label="Your profile">
              <Avatar name={viewer.displayName ?? viewer.handle ?? '?'} src={viewer.avatarUrl ?? null} size={40} />
              <span className="eyebrow text-yellow">Profile</span>
            </Link>
          ) : null
        }
      />
      <div className="mx-auto max-w-3xl space-y-4 px-4 pb-12 pt-4">
        <Card padded={false}>
          <ListGroup bare aria-label="Social">
            <ListRow href="/posts" title="Posts" subtitle="Trip posts and write-ups from the crew" />
            <ListRow href="/members" title="Members" subtitle="Everyone in the crew, with their profiles" />
          </ListGroup>
        </Card>
        <Card padded={false}>
          <ListGroup bare aria-label="On the map">
            <ListRow
              href="/map/community"
              title="Community map"
              subtitle="Routes, photos and pins on one map — use List on each index for the table or gallery"
            />
            <ListRow href="/photos" title="Photos" subtitle="The photo gallery, newest first" />
            <ListRow href="/pins" title="Pins" subtitle="Trailheads, camps, views and other spots" />
            <ListRow href="/routes" title="Routes" subtitle="Tracks members have shared" />
          </ListGroup>
        </Card>
        <Card padded={false}>
          <ListGroup bare>
            <ListRow href="/peaks" title="Peaks" subtitle="Peak lists and your progress on them" />
          </ListGroup>
        </Card>
      </div>
    </PageWrapper>
  );
}