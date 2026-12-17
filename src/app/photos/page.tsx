import PageWrapper from '@/components/ui/PageWrapper';
import { Button } from '@/components/hub/Button';
import { Card } from '@/components/hub/Card';
import { PhotoGrid } from '@/components/profile/ProfileLists';
import { PhotoMemberFilter } from '@/components/photos/PhotoMemberFilter';
import { getViewer } from '@/app/sign-in/actions';
import { isDatabaseConfigured } from '@/db';
import { cleanHandle, parseCursor, type GalleryPhoto } from '@/lib/gallery';
import { listGalleryCached, listPhotoMembersCached } from '@/lib/public-reads';
import { viewerCanContribute } from '@/lib/membership';
import { loadFailed } from '@/lib/load-error';
import { HubPage } from '@/components/hub/Page';
import { CommunityIndexSwitcher } from '@/components/community/CommunityIndexSwitcher';

export const metadata = { title: 'Photos' };

export const dynamic = 'force-dynamic';

export default async function PhotosPage({
  searchParams,
}: {
  searchParams: Promise<{ who?: string; before?: string }>;
}) {
  const params = await searchParams;
  const who = cleanHandle(params.who);
  const before = parseCursor(params.before);
  const viewer = await getViewer();
  let photos: GalleryPhoto[] = [];
  let next: string | null = null;
  let members: Array<{ handle: string; name: string }> = [];
  let error: string | null = null;
  if (!isDatabaseConfigured()) {
    error = 'Postgres is not connected, so photos cannot load.';
  } else {
    try {
      const [page, people] = await Promise.all([listGalleryCached({ handle: who, before }), listPhotoMembersCached()]);
      photos = page.photos;
      next = page.next;
      members = people;
    } catch (err) {
      error = loadFailed('photo gallery', err, 'Photos did not load. Try again in a minute.');
    }
  }
  const canAdd = viewerCanContribute(viewer);
  const query = (extra: Record<string, string>) => {
    const search = new URLSearchParams({ ...(who ? { who } : {}), ...extra }).toString();
    return search ? `/photos?${search}` : '/photos';
  };

  return (
    <PageWrapper>
      <HubPage
        title="Photos"
        width="5xl"
        trailing={
          <div className="flex w-full flex-col items-stretch gap-2 sm:w-auto sm:items-end">
            <CommunityIndexSwitcher index="photos" className="w-full sm:w-auto" />
            {canAdd ? <Button href="/upload?kind=photo" kind="yellow">+ Add photos</Button> : null}
          </div>
        }
      >
        <Card>
          {error ? <p className="text-sm font-bold">{error}</p> : (
            <div className="space-y-4">
              {members.length > 1 ? <PhotoMemberFilter value={who ?? ''} members={members} /> : null}
              {photos.length === 0 ? <p className="text-sm">No photos yet.</p> : (
                <PhotoGrid photos={photos} manage={false} profilePath="/photos" wide />
              )}
              {before || next ? (
                <div className="flex flex-wrap gap-2">
                  {before ? <Button href={query({})}>Newest</Button> : null}
                  {next ? <Button href={query({ before: next })}>Older photos</Button> : null}
                </div>
              ) : null}
            </div>
          )}
        </Card>
      </HubPage>
    </PageWrapper>
  );
}
