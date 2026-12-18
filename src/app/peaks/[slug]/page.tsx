import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Avatar } from '@/components/hub/Avatar';
import { Notice } from '@/components/hub/Notice';
import PageWrapper from '@/components/ui/PageWrapper';
import { Card } from '@/components/hub/Card';
import { PeakCheck } from '@/components/peaks/PeakCheck';
import { getViewer } from '@/app/sign-in/actions';
import { loadCatalogPeakBySlug } from '@/lib/catalog/load-peak';
import { pairedPlaceId } from '@/lib/mountains';
import { findMountainPlaceCatalogEntry } from '@/lib/mountain-weather/places';
import { placeHref } from '@/lib/mountain-weather/slugs';
import { NearestStationLink } from '@/components/nearest/NearestStationLink';
import { nearestCatalogStation } from '@/lib/nearest-catalog-station';
import { pagePreviewHref } from '@/lib/maps/page-preview';
import { viewerCanContribute } from '@/lib/membership';
import { listPeakVisitors, type PeakRow } from '@/lib/summits';
import { isDatabaseConfigured } from '@/db';
import { loadFailed } from '@/lib/load-error';
import { HubPage } from '@/components/hub/Page';
import { PeakFinderLink } from '@/components/peaks/PeakFinderLink';
import { PeakCrossLinks } from '@/components/cross-links/DerivedNearbyCard';
import { derivedNearestWeatherPlace } from '@/lib/pin-derived-near';
import { PageMapPreview } from '@/components/map/PageMapPreview';
import { backcountryPreviewPins, marksFromMapData } from '@/lib/maps/page-preview';
import { loadMapDataNear } from '@/lib/posts';
import { mtnForecastListNoteForPlace } from '@/lib/mountain-weather/mtn-point-catalog';

// Dynamic because it reads the viewer's cookie; the visitor list itself is cached (listPeakVisitors).
export const dynamic = 'force-dynamic';

const AREAS: Record<string, string> = {
  cat3500: 'Catskills, NY',
  adk46: 'Adirondacks, NY',
  nh48: 'New Hampshire',
  vt4000: 'Vermont',
  me4000: 'Maine',
};

const LISTS: Record<string, string> = {
  cat3500: 'Catskill 3500',
  adk46: 'Adirondack 46',
  nh48: 'New Hampshire 48',
  vt4000: 'Vermont 4000',
  me4000: 'Maine 4000',
};

export default async function PeakPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const peak = await loadCatalogPeakBySlug(slug);
  if (!peak) notFound();
  const list = LISTS[peak.listId] ?? peak.listId;
  const areaName = AREAS[peak.listId] ?? 'Northeast';
  // "New Hampshire · New Hampshire 48" says the state twice.
  const area = list.startsWith(areaName) ? null : areaName;

  const viewer = await getViewer();
  const ready = isDatabaseConfigured();
  let error: string | null = ready ? null : 'Postgres is not connected, so who has been here cannot be loaded.';
  let people: PeakRow[] = [];
  if (ready) {
    try {
      people = await listPeakVisitors(peak.slug);
    } catch (err) {
      error = loadFailed('peak page', err, 'Who has been here did not load. Try again in a minute.');
    }
  }

  const pairedId = await pairedPlaceId(peak.slug);
  const paired = pairedId ? await findMountainPlaceCatalogEntry(pairedId) : null;
  const forecastHref = paired ? placeHref(paired.id) : null;
  const weatherPlace = paired
    ? { kind: 'place' as const, name: paired.name, href: forecastHref!, distanceM: 0 }
    : await derivedNearestWeatherPlace(peak.lat, peak.lng);
  const mapHref = pagePreviewHref({ mapId: 'backcountry', lat: peak.lat, lng: peak.lng, zoom: 13 }) ?? '/map/backcountry';
  const nearestStation = await nearestCatalogStation('weather', peak.lat, peak.lng);
  let nearMarks = { pins: [] as ReturnType<typeof marksFromMapData>['pins'], lines: [] as ReturnType<typeof marksFromMapData>['lines'] };
  if (ready) {
    try {
      nearMarks = marksFromMapData(await loadMapDataNear(viewer?.id ?? null, { lng: peak.lng, lat: peak.lat }));
    } catch {
      // The preview still shows the peak itself.
    }
  }

  const canMark = Boolean(!error && viewerCanContribute(viewer));
  const mine = (viewer && people.find((person) => person.userId === viewer.id)?.count) || 0;
  const visitors = [...people].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <PageWrapper>
      <HubPage
        title={peak.name}
        width="3xl"
        subtitle={[`${peak.elevationFt.toLocaleString('en-US')} ft`, area, list].filter(Boolean).join(' · ')}
      >
        {peak.note ? <Notice>{peak.note}</Notice> : null}
        {error ? <Notice tone="error">{error}</Notice> : null}

        {canMark ? (
          <div className="flex flex-wrap gap-2">
            <PeakCheck peakSlug={peak.slug} count={mine} />
          </div>
        ) : mine ? (
          <p className="text-meta font-bold">✓ In your peaks{mine > 1 ? ` ×${mine}` : ''}</p>
        ) : null}

        <PeakFinderLink subtitle="See this peak and the others around you through your phone camera" />

        {forecastHref ? (
          <p className="text-sm">
            <Link href={forecastHref} className="font-bold underline">
              Open {paired?.name ?? peak.name} forecast dashboard
            </Link>
            {' '}— Now, forecast, radar and snow for this mountain.
            {(() => {
              const mtnNote = mtnForecastListNoteForPlace(pairedId);
              return mtnNote ? ` Includes ${mtnNote}.` : '';
            })()}
          </p>
        ) : null}
        <NearestStationLink match={nearestStation} />
        <PeakCrossLinks weatherPlace={weatherPlace} sameMountain={paired != null} mapHref={mapHref} />

        <Card title="Who has been here">
          {visitors.length === 0 ? (
            <p className="text-meta text-ink-2">Nobody yet.</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {visitors.map((person) => {
                const body = (
                  <>
                    <Avatar name={person.name} size={28} />
                    <span className="min-w-0 truncate text-meta">{person.name}</span>
                  </>
                );
                return (
                  <li key={person.userId} className="min-w-0">
                    {person.handle ? (
                      <Link href={`/user/${person.handle}`} className="tile flex min-h-11 max-w-full items-center gap-2 px-2.5 no-underline">{body}</Link>
                    ) : (
                      <span className="tile flex min-h-11 max-w-full items-center gap-2 px-2.5">{body}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
        <PageMapPreview
          mapId="backcountry"
          lat={peak.lat}
          lng={peak.lng}
          label={peak.name}
          pins={[...nearMarks.pins, ...backcountryPreviewPins(peak.lat, peak.lng)]}
          lines={nearMarks.lines}
        />
      </HubPage>
    </PageWrapper>
  );
}
