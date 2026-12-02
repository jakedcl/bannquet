import type { ReactNode } from 'react';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import PageWrapper from '@/components/ui/PageWrapper';
import { Pager, PhotoGrid, PinRows, PostRows, RouteRows } from '@/components/profile/ProfileLists';
import { Card } from '@/components/hub/Card';
import { HubPage } from '@/components/hub/Page';
import { getViewer } from '@/app/sign-in/actions';
import { listPage, slicePage } from '@/lib/list-page';
import { loadProfilePins } from '@/lib/pins';
import { loadProfileLibrary } from '@/lib/posts';
import { profileMember } from '@/lib/profile-member';
import { canDeleteOwned } from '@/lib/membership';
import { listPostsByOwner } from '@/lib/feed-posts';
import { loadFailed } from '@/lib/load-error';

export const dynamic = 'force-dynamic';

const SECTIONS = {
  posts: 'Posts',
  routes: 'Routes',
  pins: 'Pins',
  photos: 'Photos',
} as const;

type Section = keyof typeof SECTIONS;

function isSection(value: string): value is Section {
  return Object.prototype.hasOwnProperty.call(SECTIONS, value);
}

type ProfileSectionData =
  | { kind: 'posts'; total: number; pages: number; page: number; posts: Awaited<ReturnType<typeof listPostsByOwner>> }
  | { kind: 'routes'; total: number; pages: number; page: number; routes: Awaited<ReturnType<typeof loadProfileLibrary>>['routes'] }
  | { kind: 'pins'; total: number; pages: number; page: number; pins: Awaited<ReturnType<typeof loadProfilePins>> }
  | { kind: 'photos'; total: number; pages: number; page: number; photos: Awaited<ReturnType<typeof loadProfileLibrary>>['photos'] };

async function loadProfileSection(section: Section, memberId: string, page: number): Promise<ProfileSectionData> {
  if (section === 'posts') {
    const posts = await listPostsByOwner(memberId);
    return { kind: 'posts', posts, total: posts.length, pages: 1, page: 1 };
  }
  if (section === 'routes') {
    const routes = (await loadProfileLibrary(memberId)).routes;
    const sliced = slicePage(routes, page);
    return { kind: 'routes', routes: sliced.rows, total: sliced.total, pages: sliced.pages, page: sliced.page };
  }
  if (section === 'pins') {
    const pins = await loadProfilePins(memberId);
    const sliced = slicePage(pins, page);
    return { kind: 'pins', pins: sliced.rows, total: sliced.total, pages: sliced.pages, page: sliced.page };
  }
  const sliced = slicePage((await loadProfileLibrary(memberId)).photos, page);
  return { kind: 'photos', photos: sliced.rows, total: sliced.total, pages: sliced.pages, page: sliced.page };
}

function sectionBody(
  loaded: ProfileSectionData,
  manage: boolean,
  handle: string,
  viewer: { id: string; role: 'member' | 'admin' | 'pending' } | null,
  ownerId: string,
): ReactNode {
  if (loaded.total === 0) return <p className="text-sm">No {loaded.kind} yet.</p>;
  if (loaded.kind === 'posts') return <PostRows posts={loaded.posts} manage={manage} viewer={viewer} ownerId={ownerId} />;
  if (loaded.kind === 'routes') {
    return <RouteRows routes={loaded.routes} manage={manage} profilePath={`/user/${handle}`} viewer={viewer} ownerId={ownerId} />;
  }
  if (loaded.kind === 'pins') return <PinRows pins={loaded.pins} manage={manage} viewer={viewer} ownerId={ownerId} />;
  return <PhotoGrid photos={loaded.photos} manage={manage} profilePath={`/user/${handle}`} viewer={viewer} ownerId={ownerId} />;
}

export default async function ProfileSectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ username: string; section: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { username, section } = await params;
  // Peaks has no page of its own: the profile's Peaks tab shows the whole list. Old links
  // (including the earlier /climbs address) land there.
  if (section === 'peaks' || section === 'climbs') redirect(`/user/${encodeURIComponent(username)}`);
  if (!isSection(section)) notFound();
  const member = await profileMember(username, section);
  const viewer = await getViewer();
  const manage = Boolean(viewer && canDeleteOwned({
    actorRole: viewer.role,
    actorId: viewer.id,
    ownerId: member.id,
  }));
  const handle = member.handle ?? username;
  const path = `/user/${handle}/${section}`;
  const page = listPage((await searchParams).page);
  const name = member.displayName || member.handle || 'Friend';

  let error: string | null = null;
  let loaded: ProfileSectionData | null = null;

  try {
    loaded = await loadProfileSection(section, member.id, page);
  } catch (err) {
    error = loadFailed('profile list', err, 'This list did not load. Try again in a minute.');
  }

  const body = loaded ? sectionBody(loaded, manage, handle, viewer, member.id) : null;

  return (
    <PageWrapper>
      <HubPage
        title={SECTIONS[section]}
        eyebrow={<Link href={`/user/${handle}`} className="underline">{name}</Link>}
        width="3xl"
      >
        <Card>
          {error ? <p className="text-sm font-bold">{error}</p> : body}
          {error || !loaded || loaded.kind === 'posts' ? null : (
            <Pager page={loaded.page} pages={loaded.pages} path={path} />
          )}
        </Card>
      </HubPage>
    </PageWrapper>
  );
}
