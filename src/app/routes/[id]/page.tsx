import Link from 'next/link';
import { notFound } from 'next/navigation';
import PageWrapper from '@/components/ui/PageWrapper';
import { RouteDetailMap } from '@/components/routes/RouteDetailMap';
import { PageMapPreview } from '@/components/map/PageMapPreview';
import { marksFromMapData } from '@/lib/maps/page-preview';
import { ConfirmDelete } from '@/components/delete/ConfirmDelete';
import { RoutePhotoGrid, RoutePhotoLinkManager } from '@/components/routes/RoutePhotoLinks';
import { RouteTitleForm } from '@/components/routes/RouteTitleForm';
import { Card } from '@/components/hub/Card';
import { deleteRouteAction } from '@/app/library/actions';
import { getViewer } from '@/app/sign-in/actions';
import { isDatabaseConfigured } from '@/db';
import { ACTIVITY_META, isActivity, mapColorForActivity } from '@/lib/activities';
import { LinkedText } from '@/components/ui/LinkedText';
import { formatFeetGain, formatMiles } from '@/lib/gpx';
import { loadRoute } from '@/lib/library';
import { listMentionsFor, loadRouteFor, loadRoutePhotosFor } from '@/lib/public-reads';
import { seesWholeRoute } from '@/lib/route-privacy';
import { canEditOwned } from '@/lib/membership';
import { loadMapDataNear } from '@/lib/posts';
import { adminPowerActing, adminPowerLabel } from '@/lib/admin-ui';
import { loadFailed } from '@/lib/load-error';
import { formatTripDate } from '@/lib/utils';
import { HubPage } from '@/components/hub/Page';
import { Button } from '@/components/hub/Button';
import { MentionedInPosts } from '@/components/cross-links/MentionedInPosts';
import { unifiedMapDeepLink } from '@/lib/maps/map-scene/deep-link';

export const dynamic = 'force-dynamic';

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function RoutePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!ID.test(id)) notFound();
  if (!isDatabaseConfigured()) {
    return (
      <PageWrapper>
        <HubPage title="Route" width="3xl">
          <Card>
            <p className="text-sm font-bold">The site database is not reachable, so this route cannot be loaded.</p>
          </Card>
        </HubPage>
      </PageWrapper>
    );
  }

  const viewer = await getViewer();
  let route: Awaited<ReturnType<typeof loadRoute>> = null;
  let error: string | null = null;
  try {
    route = await loadRouteFor(id, viewer?.id ?? null);
  } catch (err) {
    error = loadFailed('route page', err, 'That route did not load. Try again in a minute.');
  }
  if (error) {
    return (
      <PageWrapper>
        <HubPage title="Route" width="3xl">
          <Card>
            <p className="text-sm font-bold">{error}</p>
          </Card>
        </HubPage>
      </PageWrapper>
    );
  }
  if (!route) notFound();

  const manage = Boolean(viewer && canEditOwned({
    actorRole: viewer.role,
    actorId: viewer.id,
    ownerId: route.userId,
  }));
  const deleteAdminPower = Boolean(viewer && adminPowerActing({
    role: viewer.role,
    actorId: viewer.id,
    ownerId: route.userId,
  }));
  const editAdminPower = deleteAdminPower;
  const { loadOwnerPhotosForRouteLink } = await import('@/lib/photo-route-links');
  const [map, linkedPhotos, pickerPhotos, mentioned] = await Promise.all([
    route.lat != null && route.lng != null ? loadMapDataNear(viewer?.id ?? null, { routeId: route.id }).catch(() => null) : null,
    loadRoutePhotosFor(route.id, viewer?.id ?? null),
    manage && route.userId ? loadOwnerPhotosForRouteLink(route.id, route.userId) : Promise.resolve([]),
    listMentionsFor('route', route.id, viewer?.id ?? null).catch(() => []),
  ]);

  return (
    <PageWrapper leaf={route.name}>
      <HubPage
        title={route.name}
        width="3xl"
        subtitle={
          <>
            {route.date ? `${formatTripDate(route.date, 'long')} · ` : ''}
            {isActivity(route.activity) ? ACTIVITY_META[route.activity].label : route.activity}
            {route.distanceM != null ? ` · ${formatMiles(route.distanceM)}` : ''}
            {route.elevGainM != null ? ` · ${formatFeetGain(route.elevGainM)}` : ''}
          </>
        }
      >
        <Card>
          <p className="t-body">
            {route.handle ? <Link href={`/user/${route.handle}`} className="font-bold underline">{route.who}</Link> : route.who}
            {route.hideEnds
              ? seesWholeRoute({ hideEnds: true, ownerId: route.userId }, viewer?.id ?? null)
                ? ' · Start and end hidden from others'
                : ' · Start and end hidden'
              : ''}
          </p>
          {route.notes ? <div className="mt-3"><LinkedText text={route.notes} /></div> : null}
          {manage ? (
            <RouteTitleForm
              key={`${route.title ?? ''}\n${route.notes ?? ''}\n${route.hideEnds}`}
              id={route.id}
              title={route.title ?? ''}
              notes={route.notes ?? ''}
              hideEnds={route.hideEnds}
              adminPower={editAdminPower}
            />
          ) : null}
          <div className={route.notes || manage ? 'mt-4' : undefined}>
            <Button
              href={
                route.lat != null && route.lng != null
                  ? unifiedMapDeepLink({
                      mapId: 'community',
                      lat: route.lat,
                      lng: route.lng,
                      selection: { kind: 'track', id: route.id },
                    }) ?? '/map'
                  : `/map?track=${route.id}`
              }
              kind="brown"
            >
              Open on the map
            </Button>
          </div>
        </Card>
        <MentionedInPosts posts={mentioned} />
        {linkedPhotos.length > 0 ? (
          <Card title="Photos on this route">
            <RoutePhotoGrid photos={linkedPhotos} />
          </Card>
        ) : null}
        {map && route.lat != null && route.lng != null ? (() => {
          const feature = map.lines.features.find(
            (item) => item.properties?.trackId === route.id && item.geometry.type === 'LineString',
          );
          const coords =
            feature?.geometry.type === 'LineString'
              ? (feature.geometry.coordinates as [number, number][])
              : [];
          const routeColor = mapColorForActivity(
            isActivity(route.activity) ? route.activity : 'walk',
          );
          const preview = marksFromMapData(map);
          return (
            <>
              <div className="h-80 min-h-[420px]">
                <RouteDetailMap
                  points={map.points}
                  lines={map.lines}
                  focus={{ lng: route.lng, lat: route.lat, zoom: 12 }}
                  replayCoords={coords}
                  activity={route.activity}
                  routeColor={routeColor}
                />
              </div>
              <PageMapPreview
                mapId="community"
                lat={route.lat}
                lng={route.lng}
                label={route.name}
                selection={{ kind: 'track', id: route.id }}
                pins={preview.pins}
                lines={preview.lines}
              />
            </>
          );
        })() : null}
        {manage && pickerPhotos.length > 0 ? (
          <Card title="Photos">
            <RoutePhotoLinkManager trackId={route.id} photos={pickerPhotos} />
          </Card>
        ) : null}
        {manage && viewer ? (
          <Card title="Manage">
            <ConfirmDelete
              action={deleteRouteAction}
              confirm="Delete this route?"
              adminPower={deleteAdminPower}
              label={deleteAdminPower ? adminPowerLabel('Delete route').ariaLabel : undefined}
              fields={{ id: route.id, returnTo: viewer.handle ? `/user/${viewer.handle}` : '/' }}
            />
          </Card>
        ) : null}
      </HubPage>
    </PageWrapper>
  );
}
