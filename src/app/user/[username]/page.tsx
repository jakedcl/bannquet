import { AvatarImage } from '@/components/ui/AvatarImage';
import { notFound, redirect } from 'next/navigation';
import PageWrapper from '@/components/ui/PageWrapper';
import { PeakRows, PhotoGrid, PinRows, PostRows, RouteRows, SeeAll } from '@/components/profile/ProfileLists';
import { Tag } from '@/components/hub/Button';
import { Button } from '@/components/hub/Button';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { Card } from '@/components/hub/Card';
import { HubPage } from '@/components/hub/Page';
import { ProfileEmptyTab } from '@/components/profile/ProfileEmptyTab';
import { ProfileTabs } from '@/components/profile/ProfileTabs';
import { getViewer, signOutAction } from '@/app/sign-in/actions';
import { findHandleRedirect, findMemberByHandle } from '@/lib/auth/members';
import { ACTIVITY_META } from '@/lib/activities';
import { loadLoggedActivities, loadProfilePins } from '@/lib/pins';
import { loadProfileLibrary } from '@/lib/posts';
import { homeStateLabel } from '@/lib/us-states';
import { allPeaks, challengeProgress, loadChallenges } from '@/lib/challenges';
import { canDeleteOwned } from '@/lib/membership';
import { PROFILE_PREVIEW } from '@/lib/list-page';
import { listMemberPeakRows, summitCountsForUser } from '@/lib/summits';
import { challengePeakHrefsFromCatalog } from '@/lib/mountains';
import { listPostsByOwner } from '@/lib/feed-posts';
import { loadFailed } from '@/lib/load-error';

export const dynamic = 'force-dynamic';

export default async function UserPage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const member = await findMemberByHandle(username);
  if (!member) {
    const nextHandle = await findHandleRedirect(username);
    if (nextHandle) redirect(`/user/${nextHandle}`);
    notFound();
  }
  const viewer = await getViewer();
  const challenges = await loadChallenges();
  let library: Awaited<ReturnType<typeof loadProfileLibrary>> = { routes: [], photos: [] };
  let activities: Awaited<ReturnType<typeof loadLoggedActivities>> = [];
  let pins: Awaited<ReturnType<typeof loadProfilePins>> = [];
  let summitCounts: Awaited<ReturnType<typeof summitCountsForUser>> = [];
  let peakRows: Awaited<ReturnType<typeof listMemberPeakRows>> = [];
  let posts: Awaited<ReturnType<typeof listPostsByOwner>> = [];
  let error: string | null = null;
  try {
    [library, activities, pins, summitCounts, peakRows, posts] = await Promise.all([
      loadProfileLibrary(member.id),
      loadLoggedActivities(member.id),
      loadProfilePins(member.id),
      summitCountsForUser(member.id),
      listMemberPeakRows(member.id),
      listPostsByOwner(member.id),
    ]);
  } catch (err) {
    error = loadFailed('profile', err, 'This page did not load. Try again in a minute.');
  }
  const manage = Boolean(viewer && canDeleteOwned({
    actorRole: viewer.role,
    actorId: viewer.id,
    ownerId: member.id,
  }));
  const isOwner = viewer?.id === member.id;
  const peakNames = new Map((await allPeaks()).map((peak) => [peak.slug, peak.name]));
  const startedChallenges = challenges.flatMap((challenge) => {
    const climbed = summitCounts.find((row) => row.listId === challenge.id)?.count ?? 0;
    if (climbed < 1) return [];
    return [{ challenge, progress: challengeProgress(challenge.peaks.length, climbed) }];
  });
  const peakHrefs = await challengePeakHrefsFromCatalog(peakRows.map((row) => row.peakSlug));
  const ownPeaks = [...peakRows].reverse().map((row) => ({
    ...row,
    href: peakHrefs[row.peakSlug] ?? `/places/${row.peakSlug}`,
  }));
  const profilePath = `/user/${member.handle ?? username}`;

  const name = member.displayName || member.handle || 'Friend';
  const region = homeStateLabel(member.homeRegion);

  return (
    <PageWrapper>
      <HubPage title={name} subtitle={member.handle ? `@${member.handle}` : undefined} width="3xl">
        <Card>
          <div className="flex items-start gap-4">
            {member.avatarUrl ? (
              <AvatarImage
                src={member.avatarUrl}
                width={88}
                height={88}
                className="avatar-frame h-[88px] w-[88px] object-cover"
              />
            ) : (
              <div className="avatar-frame flex h-[88px] w-[88px] items-center justify-center bg-surface-gray text-2xl font-bold">
                {name.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="space-y-2">
              {activities.length > 0 ? (
                <div className="flex flex-wrap gap-1">
                  {activities.map((activity) => (
                    <Tag kind="gray" key={activity}>{ACTIVITY_META[activity].label}</Tag>
                  ))}
                </div>
              ) : null}
              {region ? <p className="text-sm">Home: {region}</p> : null}
              {viewer?.id === member.id ? (
                <Button href="/account#edit-profile" kind="yellow">Edit profile</Button>
              ) : null}
            </div>
          </div>
          {member.bio ? <p className="mt-4 whitespace-pre-wrap text-sm">{member.bio}</p> : null}
        </Card>
        {error ? (
          <p className="t-body font-bold">{error}</p>
        ) : null}
        <ProfileTabs
          tabs={[
            {
              id: 'peaks',
              label: 'Peaks',
              show: startedChallenges.length > 0 || ownPeaks.length > 0,
              content: (
                <div className="space-y-4">
                  {startedChallenges.length > 0 ? (
                    <Card title="Challenges" padded={false}>
                      <ul className="ui-list">
                        {startedChallenges.map(({ challenge, progress }) => (
                          <li key={challenge.id} className="px-3.5 py-3">
                            <div className="flex items-center justify-between gap-3">
                              <p className="min-w-0 font-heading text-meta font-bold uppercase [overflow-wrap:anywhere]">{challenge.short}</p>
                              {progress.complete ? (
                                <Tag kind="green">Done</Tag>
                              ) : (
                                <span className="shrink-0 text-caption text-ink-2">{progress.climbed} of {progress.total} peaks</span>
                              )}
                            </div>
                            <div
                              className="well mt-2 h-3 overflow-hidden"
                              role="progressbar"
                              aria-label={`${challenge.short}: ${progress.climbed} of ${progress.total} peaks`}
                              aria-valuemin={0}
                              aria-valuemax={progress.total}
                              aria-valuenow={progress.climbed}
                            >
                              <div className="h-full bg-brand-light" style={{ width: `${progress.total > 0 ? Math.round((progress.climbed / progress.total) * 100) : 0}%` }} />
                            </div>
                          </li>
                        ))}
                      </ul>
                    </Card>
                  ) : null}
                  {ownPeaks.length > 0 ? (
                    <Card title={`Peaks (${ownPeaks.length})`}>
                      <PeakRows peaks={ownPeaks} names={Object.fromEntries(peakNames)} manage={manage} collapsed viewer={viewer} ownerId={member.id} />
                    </Card>
                  ) : null}
                </div>
              ),
            },
            {
              id: 'posts',
              label: 'Posts',
              show: isOwner || posts.length > 0,
              content: (
                <Card title="Posts">
                  {posts.length === 0 && isOwner ? (
                    <ProfileEmptyTab kind="post" />
                  ) : (
                    <>
                      <PostRows posts={posts} manage={manage} collapsed viewer={viewer} ownerId={member.id} />
                      <SeeAll href={`${profilePath}/posts`} total={posts.length} />
                    </>
                  )}
                </Card>
              ),
            },
            {
              id: 'routes',
              label: 'Routes',
              show: isOwner || library.routes.length > 0,
              content: (
                <Card title="Routes">
                  {library.routes.length === 0 && isOwner ? (
                    <ProfileEmptyTab kind="route" />
                  ) : (
                    <>
                      <RouteRows routes={library.routes} manage={manage} profilePath={profilePath} collapsed viewer={viewer} ownerId={member.id} />
                      <SeeAll href={`${profilePath}/routes`} total={library.routes.length} />
                    </>
                  )}
                </Card>
              ),
            },
            {
              id: 'pins',
              label: 'Pins',
              show: isOwner || pins.length > 0,
              content: (
                <Card title="Pins">
                  {pins.length === 0 && isOwner ? (
                    <ProfileEmptyTab kind="pin" />
                  ) : (
                    <>
                      <PinRows pins={pins} manage={manage} collapsed viewer={viewer} ownerId={member.id} />
                      <SeeAll href={`${profilePath}/pins`} total={pins.length} />
                    </>
                  )}
                </Card>
              ),
            },
            {
              id: 'photos',
              label: 'Photos',
              show: isOwner || library.photos.length > 0,
              content: (
                <Card title="Photos">
                  {library.photos.length === 0 && isOwner ? (
                    <ProfileEmptyTab kind="photo" />
                  ) : (
                    <>
                      <PhotoGrid photos={library.photos.slice(0, PROFILE_PREVIEW)} manage={manage} profilePath={profilePath} viewer={viewer} ownerId={member.id} />
                      <SeeAll href={`${profilePath}/photos`} total={library.photos.length} />
                    </>
                  )}
                </Card>
              ),
            },
          ]}
        />
        {viewer?.id === member.id ? (
          <form action={signOutAction}>
            <SubmitButton pendingLabel="Signing out…">Log out</SubmitButton>
          </form>
        ) : null}
      </HubPage>
    </PageWrapper>
  );
}
