import { SmallPhotoImage } from '@/components/ui/SmallPhotoImage';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import PageWrapper from '@/components/ui/PageWrapper';
import { MapCanvas } from '@/components/map/MapCanvas';
import { PageMapPreview } from '@/components/map/PageMapPreview';
import { marksFromMapData } from '@/lib/maps/page-preview';
import { DeletePinButton, PinForm } from '@/components/pins/PinForm';
import { Tag } from '@/components/hub/Button';
import { Button } from '@/components/hub/Button';
import { Card } from '@/components/hub/Card';
import { getViewer } from '@/app/sign-in/actions';
import { ACTIVITY_META, isActivity } from '@/lib/activities';
import { isDatabaseConfigured } from '@/db';
import { adminPowerActing } from '@/lib/admin-ui';
import { canEditOwned } from '@/lib/membership';
import { loadPin } from '@/lib/pins';
import { listMentionsFor, loadPinFor } from '@/lib/public-reads';
import { PIN_KIND_LABELS, isPinKind } from '@/lib/pin-kinds';
import { loadMapDataNear } from '@/lib/posts';
import { formatTripDate } from '@/lib/utils';
import { loadFailed } from '@/lib/load-error';
import { HubPage } from '@/components/hub/Page';
import { MentionedInPosts } from '@/components/cross-links/MentionedInPosts';
import { DerivedNearbyCard } from '@/components/cross-links/DerivedNearbyCard';
import { derivedCatalogLink, pinMapHref } from '@/lib/pin-derived-near';

export const dynamic = 'force-dynamic';

const PIN_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function PinPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!PIN_ID.test(id)) notFound();
  if (!isDatabaseConfigured()) {
    return (
      <PageWrapper>
        <HubPage title="Pin" width="3xl">
          <Card>
            <p className="text-sm font-bold">Postgres is not connected, so this pin cannot be loaded.</p>
          </Card>
        </HubPage>
      </PageWrapper>
    );
  }
  // Signed out (every crawler) reads the week-long copy; a signed-in member reads live. See public-reads.ts.
  const viewer = await getViewer();
  let pin: Awaited<ReturnType<typeof loadPin>> = null;
  let error: string | null = null;
  try {
    pin = await loadPinFor(id, viewer?.id ?? null);
  } catch (err) {
    error = loadFailed('pin', err, 'That pin did not load. Try again in a minute.');
  }
  if (error) {
    return (
      <PageWrapper>
        <HubPage title="Pin" width="3xl">
          <Card>
            <p className="text-sm font-bold">{error}</p>
          </Card>
        </HubPage>
      </PageWrapper>
    );
  }
  if (!pin) notFound();

  const manage = Boolean(viewer && canEditOwned({
    actorRole: viewer.role,
    actorId: viewer.id,
    ownerId: pin.createdBy,
  }));
  const editAdminPower = Boolean(viewer && adminPowerActing({
    role: viewer.role,
    actorId: viewer.id,
    ownerId: pin.createdBy,
  }));
  const [data, mentioned, nearby] = await Promise.all([
    loadMapDataNear(viewer?.id ?? null, { lng: pin.lng, lat: pin.lat }),
    listMentionsFor('pin', pin.id, viewer?.id ?? null).catch(() => []),
    Promise.resolve(derivedCatalogLink(pin.lat, pin.lng)),
  ]);
  const activity = pin.activity && isActivity(pin.activity) ? ACTIVITY_META[pin.activity].label : null;
  const category = isPinKind(pin.kind) ? PIN_KIND_LABELS[pin.kind] : 'Other';

  return (
    <PageWrapper leaf={pin.title}>
      <HubPage
        title={pin.title}
        width="3xl"
        subtitle={
          <>
            {formatTripDate(pin.visitedOn)}
            {' · '}
            {pin.handle ? <Link href={`/user/${pin.handle}`} className="font-bold underline">{pin.who}</Link> : pin.who}
          </>
        }
      >
        <div className="flex flex-wrap items-center gap-2">
          {activity ? <Tag kind="gray">{activity}</Tag> : null}
          <Tag kind="gray">{category}</Tag>
        </div>
        <Card>
          {pin.note ? <p className="mb-4 whitespace-pre-wrap t-body">{pin.note}</p> : null}
          {pin.photos.length > 0 ? (
            <div className="mb-4 grid grid-cols-3 gap-2">
              {pin.photos.map((photo) => (
                <Link key={photo.id} href={`/photos/${photo.id}`}>
                  <SmallPhotoImage
                    url={photo.url}
                    thumbUrl={photo.thumbUrl}
                    alt={photo.alt || ''}
                    width={240}
                    height={240}
                    className="h-28 w-full object-cover panel"
                  />
                </Link>
              ))}
            </div>
          ) : null}
          <div>
            <Button href={pinMapHref({ id: pin.id, kind: pin.kind, lat: pin.lat, lng: pin.lng })} kind="brown">Open on the map</Button>
          </div>
        </Card>
        {nearby ? <DerivedNearbyCard link={nearby} /> : null}
        <MentionedInPosts posts={mentioned} />
        <div className="panel h-80 min-h-[420px] overflow-hidden bg-white">
          <MapCanvas
            points={data.points}
            lines={data.lines}
            focus={{ lng: pin.lng, lat: pin.lat, zoom: 12 }}
          />
        </div>
        <PageMapPreview
          mapId={pin.kind === 'put_in' ? 'fishing' : 'backcountry'}
          href={pinMapHref({ id: pin.id, kind: pin.kind, lat: pin.lat, lng: pin.lng })}
          lat={pin.lat}
          lng={pin.lng}
          label={pin.title}
          pins={marksFromMapData(data).pins}
          lines={marksFromMapData(data).lines}
        />
        {manage && viewer ? (
          <Card title="Edit">
            <PinForm
              adminPower={editAdminPower}
              initial={{
                id: pin.id,
                title: pin.title,
                note: pin.note ?? '',
                kind: pin.kind,
                lat: pin.lat,
                lng: pin.lng,
                photos: pin.photos,
              }}
            />
            <div className="mt-4">
              <DeletePinButton id={pin.id} adminPower={editAdminPower} />
            </div>
          </Card>
        ) : null}
      </HubPage>
    </PageWrapper>
  );
}
