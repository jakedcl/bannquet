import Image from 'next/image';
import { notFound } from 'next/navigation';
import PageWrapper from '@/components/ui/PageWrapper';
import { PageMapPreview } from '@/components/map/PageMapPreview';
import { marksFromMapData } from '@/lib/maps/page-preview';
import { unifiedMapDeepLink } from '@/lib/maps/map-scene/deep-link';
import { ConfirmDelete } from '@/components/delete/ConfirmDelete';
import { Card } from '@/components/hub/Card';
import { PhotoTags } from '@/components/photos/PhotoTags';
import { deletePhotoAction, updatePhotoCaptionAction } from '@/app/library/actions';
import { EditDetails, EditForm } from '@/components/edit/EditForm';
import { getViewer } from '@/app/sign-in/actions';
import { isDatabaseConfigured } from '@/db';
import { loadPhoto } from '@/lib/library';
import { listMentionsFor, loadPhotoFor } from '@/lib/public-reads';
import { canEditOwned } from '@/lib/membership';
import { loadMapDataNear } from '@/lib/posts';
import { adminPowerActing, adminPowerLabel } from '@/lib/admin-ui';
import { loadFailed } from '@/lib/load-error';
import { HubPage } from '@/components/hub/Page';
import { Button } from '@/components/hub/Button';
import { MentionedInPosts } from '@/components/cross-links/MentionedInPosts';

export const dynamic = 'force-dynamic';

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function PhotoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!ID.test(id)) notFound();
  if (!isDatabaseConfigured()) {
    return (
      <PageWrapper>
        <HubPage title="Photo" width="3xl">
          <Card>
            <p className="text-sm font-bold">The site database is not reachable, so this photo cannot be loaded.</p>
          </Card>
        </HubPage>
      </PageWrapper>
    );
  }

  const viewer = await getViewer();
  let photo: Awaited<ReturnType<typeof loadPhoto>> = null;
  let error: string | null = null;
  try {
    photo = await loadPhotoFor(id, viewer?.id ?? null);
  } catch (err) {
    error = loadFailed('photo page', err, 'That photo did not load. Try again in a minute.');
  }
  if (error) {
    return (
      <PageWrapper>
        <HubPage title="Photo" width="3xl">
          <Card>
            <p className="text-sm font-bold">{error}</p>
          </Card>
        </HubPage>
      </PageWrapper>
    );
  }
  if (!photo) notFound();

  const manage = Boolean(viewer && canEditOwned({
    actorRole: viewer.role,
    actorId: viewer.id,
    ownerId: photo.userId,
  }));
  const deleteAdminPower = Boolean(viewer && adminPowerActing({
    role: viewer.role,
    actorId: viewer.id,
    ownerId: photo.userId,
  }));
  const editAdminPower = deleteAdminPower;
  const [map, mentioned] = await Promise.all([
    photo.lat != null && photo.lng != null
      ? loadMapDataNear(viewer?.id ?? null, { lng: photo.lng, lat: photo.lat }).catch(() => null)
      : Promise.resolve(null),
    listMentionsFor('photo', photo.id, viewer?.id ?? null).catch(() => []),
  ]);

  return (
    <PageWrapper leaf={photo.caption || 'Photo'}>
      <HubPage title={photo.caption || 'Photo'} width="3xl">
        <Card>
          <Image
            src={photo.url}
            alt={photo.caption || ''}
            width={1200}
            height={800}
            unoptimized
            sizes="(max-width: 768px) 100vw, 48rem"
            className="h-auto w-full bg-white object-contain panel"
          />
          <PhotoTags photo={photo} />
          {manage ? (
            <EditDetails adminPower={editAdminPower}>
              <EditForm
                key={photo.caption ?? ''}
                action={updatePhotoCaptionAction}
                hidden={{ id: photo.id }}
                adminPower={editAdminPower}
                fields={[{ name: 'caption', label: 'Caption', value: photo.caption ?? '', maxLength: 200 }]}
              />
            </EditDetails>
          ) : null}
          <div className="mt-4">
            <Button
              href={
                photo.lat != null && photo.lng != null
                  ? unifiedMapDeepLink({
                      mapId: 'community',
                      lat: photo.lat,
                      lng: photo.lng,
                      selection: { kind: 'photo', id: photo.id },
                    }) ?? '/map'
                  : '/map'
              }
              kind="brown"
            >
              Open on the map
            </Button>
          </div>
        </Card>
        <MentionedInPosts posts={mentioned} />
        {photo.lat != null && photo.lng != null ? (
          <PageMapPreview
            mapId="community"
            lat={photo.lat}
            lng={photo.lng}
            label={photo.caption || 'Photo'}
            selection={{ kind: 'photo', id: photo.id }}
            pins={map ? marksFromMapData(map).pins : []}
            lines={map ? marksFromMapData(map).lines : []}
          />
        ) : null}
        {manage && viewer ? (
          <Card title="Manage">
            <div>
              <ConfirmDelete
                action={deletePhotoAction}
                confirm="Delete this photo?"
                adminPower={deleteAdminPower}
                label={deleteAdminPower ? adminPowerLabel('Delete photo').ariaLabel : undefined}
                fields={{ id: photo.id, returnTo: viewer.handle ? `/user/${viewer.handle}` : '/' }}
              />
            </div>
          </Card>
        ) : null}
      </HubPage>
    </PageWrapper>
  );
}
