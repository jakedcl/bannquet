import { notFound, redirect } from 'next/navigation';
import PageWrapper from '@/components/ui/PageWrapper';
import { Card } from '@/components/hub/Card';
import { HubPage } from '@/components/hub/Page';
import { Switcher } from '@/components/hub/Switcher';
import { MountainPlaceForecastCard } from '@/components/mountain-weather/MountainPlaceForecastCard';
import { PlaceSunBar } from '@/components/place/PlaceSunBar';
import { AboutSourcesSection } from '@/components/mountain-weather/AboutSourcesSection';
import { PlaceFactsSection } from '@/components/mountain-weather/PlaceFactsSection';
import {
  BaselineError,
  ForecastNowPanel,
  GridDetailsPanel,
  Next48Panel,
  SevenDayPanel,
} from '@/components/mountain-weather/BasicForecastSection';
import { AllLocationsSection } from '@/components/mountain-weather/AllLocationsSection';
import { MountainForecastSection } from '@/components/mountain-weather/MountainForecastSection';
import { AvgForecastSection } from '@/components/mountain-weather/AvgForecastSection';
import { RecForecastSection } from '@/components/mountain-weather/RecForecastSection';
import { BalloonForecastSection } from '@/components/mountain-weather/BalloonForecastSection';
import { MansfieldPackSection } from '@/components/mountain-weather/MansfieldPackSection';
import { WeatherHazardsHeader } from '@/components/mountain-weather/WeatherHazardsHeader';
import { PageSourcesSection } from '@/components/mountain-weather/PageSourcesSection';
import { Suspense, type ReactNode } from 'react';
import { WeatherLoading } from '@/components/mountain-weather/WeatherLoading';
import { BulletinsSection } from '@/components/mountain-weather/BulletinsSection';
import { LiveStationsSection } from '@/components/mountain-weather/LiveStationsSection';
import { AvalancheStatus } from '@/components/mountain-weather/AvalancheStatus';
import { SnowLinksSection, SnowSection } from '@/components/mountain-weather/SnowSection';
import { MapsSection } from '@/components/mountain-weather/MapsSection';
import { SkySection } from '@/components/mountain-weather/SkySection';
import {
  AirQualitySection,
  LandAccessSection,
  groundSourceNotes,
} from '@/components/mountain-weather/GroundAccessSection';
import {
  getMountainSection,
  getMountainState,
  type MountainPlace,
} from '@/lib/mountain-weather/places';
import { readPageSources, type PageSourceTab } from '@/lib/mountain-weather/page-sources';
import { canonicalPlaceId, placeHref, type MountainStateCode } from '@/lib/mountain-weather/slugs';
import { readAvgForPlace } from '@/lib/mountain-weather/read-place-avg';
import { readAllLocationsForPlace, readRecForPlace } from '@/lib/mountain-weather/read-place-rec';
import { bulletinOfficeForPlace } from '@/lib/mountain-weather/bulletin-bindings';
import { readBalloonForPlace } from '@/lib/mountain-weather/read-place-balloon';
import { readOfficeBulletins } from '@/lib/mountain-weather/read-office-bulletins';
import { readMansfieldPack } from '@/lib/mountain-weather/read-mansfield-pack';
import { readPlaceLive } from '@/lib/mountain-weather/read-place-live';
import { readPlaceAvalanche } from '@/lib/mountain-weather/read-place-avalanche';
import { readPlaceSnow } from '@/lib/mountain-weather/read-place-snow';
import { readMtnPointForPlace } from '@/lib/mountain-weather/read-mtn-point';
import { readNwsGridBaseline } from '@/lib/mountain-weather/readers/nws-grid-baseline';
import { readPlaceMaps } from '@/lib/mountain-weather/read-place-maps';
import { readPlaceSky } from '@/lib/mountain-weather/read-place-sky';
import { readPlaceGround } from '@/lib/mountain-weather/read-place-ground';
import { USNO_API_TWILIGHT_NOTE } from '@/lib/mountain-weather/read-place-sky';
import { ForecastTabIntro } from '@/components/mountain-weather/ForecastPanel';
import { DerivedPeakLinksCard } from '@/components/cross-links/DerivedNearbyCard';
import { MountainPeakCommunitySection } from '@/components/mountains/MountainPeakCommunitySection';
import { mountainForPlaceId } from '@/lib/mountains';
import {
  mountainPageCanonicalId,
  resolveMountainPageCatalog,
} from '@/lib/mountains/mountain-page-catalog';
import {
  backcountryPreviewPins,
  marksFromMapData,
  pagePreviewHref,
  type PagePreviewMapId,
} from '@/lib/maps/page-preview';
import { weatherPreviewPins } from '@/lib/maps/page-preview.server';
import { getViewer } from '@/app/sign-in/actions';
import { isDatabaseConfigured } from '@/db';
import { loadMapDataNear } from '@/lib/posts';
import { NearestStationLink } from '@/components/nearest/NearestStationLink';
import { nearestCatalogStation } from '@/lib/nearest-catalog-station';
import { peaksNearPoint } from '@/lib/pin-derived-near';
import { PageMapPreview } from '@/components/map/PageMapPreview';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const catalog = await resolveMountainPageCatalog((await params).slug);
  if (!catalog) return { title: 'Place' };
  return {
    title: catalog.name,
    alternates: { canonical: placeHref(mountainPageCanonicalId(catalog)) },
  };
}

const TABS = [
  { id: 'forecast', label: 'Forecast', icon: 'forecast' },
  { id: 'now', label: 'Now', icon: 'thermometer' },
  { id: 'radar', label: 'Radar', icon: 'radar' },
  { id: 'more', label: 'More', icon: 'more' },
] as const;

type TabId = (typeof TABS)[number]['id'];

function tabOf(value: string | string[] | undefined): TabId {
  const raw = Array.isArray(value) ? value[0] : value;
  return TABS.find((tab) => tab.id === raw)?.id ?? 'forecast';
}

/**
 * A mountain place: header (hero, alerts, avalanche status, sun times) on
 * every tab, then one of five tabs. Each tab only reads its own sources.
 * See docs/internal/weather-inventory.md for where each source lives.
 */
export default async function MountainPlacePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const { slug } = await params;
  const tab = tabOf((await searchParams).tab);
  const catalog = await resolveMountainPageCatalog(slug);
  if (!catalog) notFound();
  const canonicalId = mountainPageCanonicalId(catalog);
  if (canonicalPlaceId(slug) !== canonicalId) {
    redirect(placeHref(canonicalId));
  }
  const { state: stateCode, sectionId, sectionTitle, curated, ...place } = catalog;
  const stateEntry = await getMountainState(stateCode);
  if (!stateEntry) notFound();
  const section = curated ? await getMountainSection(stateCode, sectionId) : null;

  const path = placeHref(canonicalId);
  const tabHref = (id: TabId) => (id === 'forecast' ? path : `${path}?tab=${id}`);
  const snowHref = `${tabHref('now')}#snow`;
  const bulletinOffice = bulletinOfficeForPlace(place.id)?.office ?? null;
  const skip = Promise.resolve(null);

  // Start independent sources together. Each boundary below waits only for the
  // sources it displays; related panels share these same promises.
  const baseline = readNwsGridBaseline(place);
  const avalanche = readPlaceAvalanche(place.id);
  const sky = readPlaceSky(place);
  const mtnPoint = tab === 'forecast' ? readMtnPointForPlace(place.id) : skip;
  const rec = tab === 'forecast' ? readRecForPlace(place.id) : skip;
  const allLocations = tab === 'forecast' ? readAllLocationsForPlace(place.id) : skip;
  const balloon = tab === 'forecast' ? readBalloonForPlace(place.id) : skip;
  const bulletins = tab === 'forecast' && bulletinOffice ? readOfficeBulletins(bulletinOffice) : skip;
  const mansfieldPack = ['forecast', 'now'].includes(tab) ? readMansfieldPack(place.id) : skip;
  const live = tab === 'now' ? readPlaceLive(place) : skip;
  const ground = tab === 'more' ? readPlaceGround(place, stateCode, sectionId) : skip;
  const avg =
    tab === 'forecast'
      ? avalanche.then((data) => data?.avg ?? readAvgForPlace(place.id))
      : skip;
  const snow = tab === 'now' ? readPlaceSnow(place) : skip;
  const maps = tab === 'radar' ? readPlaceMaps(place, { state: stateCode, sectionId }) : skip;
  const unifiedMountain = await mountainForPlaceId(canonicalId);
  const hasChallengePeak = Boolean(unifiedMountain?.peaks.length);
  const nearbyPeaks =
    tab === 'more'
      ? (await peaksNearPoint(place.lat, place.lng)).filter((peak) => peak.href !== path)
      : [];

  const viewer = await getViewer();
  const dbReady = isDatabaseConfigured();
  let previewMapId: PagePreviewMapId = 'weather';
  let previewPins = await weatherPreviewPins(place.lat, place.lng);
  let previewLines: ReturnType<typeof marksFromMapData>['lines'] = [];
  if (hasChallengePeak) {
    previewMapId = 'backcountry';
    previewPins = backcountryPreviewPins(place.lat, place.lng);
    if (dbReady) {
      try {
        const nearMarks = marksFromMapData(
          await loadMapDataNear(viewer?.id ?? null, { lng: place.lng, lat: place.lat }),
        );
        previewPins = [...nearMarks.pins, ...previewPins];
        previewLines = nearMarks.lines;
      } catch {
        /* preview still shows the summit */
      }
    }
  }
  const nearestStation = hasChallengePeak
    ? await nearestCatalogStation('weather', place.lat, place.lng)
    : null;

  const eyebrow = `Mountains · ${sectionTitle} · ${stateCode.toUpperCase()}${place.elevationFt != null ? ` · ${place.elevationFt.toLocaleString('en-US')} ft` : ''}`;

  return (
    <PageWrapper leaf={place.name}>
      <HubPage title={place.name} eyebrow={eyebrow} width="3xl">
        <Stream label={`${place.name} forecast`} data={baseline}>
          {(baseline) => <MountainPlaceForecastCard place={place} baseline={baseline} />}
        </Stream>
        <Switcher
          label="Weather for this place"
          value={tab}
          items={TABS.map((t) => ({
            id: t.id,
            label: t.label,
            icon: t.icon,
            href: tabHref(t.id),
          }))}
        />
        {hasChallengePeak ? <MountainPeakCommunitySection placeId={place.id} /> : null}
        {hasChallengePeak ? <NearestStationLink match={nearestStation} /> : null}
        {tab === 'more' ? <DerivedPeakLinksCard title="Nearby peaks" peaks={nearbyPeaks} /> : null}
        <Stream label="Weather alerts" data={baseline}>
          {(baseline) =>
            baseline.data?.hazards?.length ? <WeatherHazardsHeader hazards={baseline.data.hazards} /> : null
          }
        </Stream>
        <Stream label="Avalanche status" data={avalanche}>
          {(avalanche) => <AvalancheStatus data={avalanche} snowHref={snowHref} onlyIssued />}
        </Stream>
        {tab === 'forecast' ? <ForecastTabIntro /> : null}
        {tab !== 'more' ? (
          <Stream label="Sunrise and sunset" data={sky}>
            {(skyData) => (
              <PlaceSunBar sky={skyData} moreHref={`${tabHref('more')}#sun-moon`} />
            )}
          </Stream>
        ) : null}

        {tab === 'forecast' ? (
          <>
            {/* Order: the hero already says now; then the next two days, the week, what the
                forecasters wrote for the mountains, and the expert detail closed at the end. */}
            <Stream label="Forecast" data={baseline}>
              {(baseline) => (
                <>
                  <BaselineError result={baseline} office={place.office} />
                  <ForecastNowPanel result={baseline} office={place.office} placeElevationFt={place.elevationFt} defaultOpen={false} />
                  <Next48Panel result={baseline} office={place.office} />
                  <SevenDayPanel result={baseline} office={place.office} />
                </>
              )}
            </Stream>
            <Stream label="Mountain forecast" data={rec}>
              {(rec) => <RecForecastSection results={rec ?? []} />}
            </Stream>
            <Stream label="Additional mountain forecast" data={Promise.all([rec, allLocations])}>
              {([rec, allLocations]) => <AllLocationsSection results={allLocationsNotInRec(allLocations, rec)} />}
            </Stream>
            <Stream label="Hourly mountain forecast" data={mtnPoint}>
              {(mtnPoint) => <MountainForecastSection result={mtnPoint} placeName={place.name} />}
            </Stream>
            <Stream label="Avalanche weather guidance" data={avg}>
              {(avgRows) => <AvgForecastSection results={avgRows} sectionId="avalanche-weather-guidance" />}
            </Stream>
            <Stream label="Mansfield forecast" data={mansfieldPack}>
              {(mansfieldPack) => <MansfieldPackSection pack={mansfieldPack} part="forecast" />}
            </Stream>
            <Stream label="Forecaster discussion" data={bulletins}>
              {(bulletins) => <BulletinsSection bundle={bulletins} />}
            </Stream>
            <Stream label="Grid details" data={baseline}>
              {(baseline) => <GridDetailsPanel result={baseline} office={place.office} />}
            </Stream>
            <Stream label="Winds aloft" data={balloon}>
              {(balloon) => <BalloonForecastSection result={balloon} />}
            </Stream>
          </>
        ) : null}

        {tab === 'now' ? (
          <>
            <Card title="On this tab" bodyClassName="text-meta">
              <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <a href="#live" className="font-bold underline">
                  Stations near here
                </a>
                <a href="#snow" className="font-bold underline">
                  Snow and avalanche
                </a>
              </p>
            </Card>
            <div id="live" className="scroll-mt-20 space-y-4">
              <Stream label="Live readings" data={live}>
                {(live) => (live ? <LiveStationsSection data={live} place={place} /> : null)}
              </Stream>
            </div>
            <div id="snow" className="scroll-mt-20 space-y-4">
            {/* Measured first, then forecasts, then links: see SnowSection. */}
            <Stream label="Snow" data={Promise.all([snow, mansfieldPack, avalanche])}>
              {([snow, mansfieldPack, avalancheData]) =>
                snow ? (
                  <div id="avalanche-guidance" className="space-y-4">
                    <SnowSection
                      data={snow}
                      place={place}
                      avalanche={avalancheData}
                      adirondackPlace={sectionId === 'adirondack-high-peaks'}
                      mansfield={
                        place.id === 'mount-mansfield' ? (
                          <MansfieldPackSection pack={mansfieldPack} part="snow" />
                        ) : null
                      }
                    />
                  </div>
                ) : (
                  <MansfieldPackSection pack={mansfieldPack} part="snow" />
                )
              }
            </Stream>
            <Stream label="Snow links" data={snow}>
              {(snow) => (snow ? <SnowLinksSection data={snow} /> : null)}
            </Stream>
            </div>
          </>
        ) : null}

        {tab === 'radar' ? (
          <Stream label="Radar" data={maps}>
            {(maps) => (maps ? <MapsSection data={maps} place={place} /> : null)}
          </Stream>
        ) : null}

        {tab === 'more' ? (
          <>
            <Stream label="Sun and moon" data={sky}>
              {(sky) => (
                <div id="sun-moon">
                  <SkySection data={sky} />
                </div>
              )}
            </Stream>
            <PlaceFactsSection place={place} stateName={stateEntry.name} sectionTitle={section?.title ?? sectionTitle} />
            <Stream label="Land and access" data={ground}>
              {(ground) =>
                ground ? (
                  <>
                    <LandAccessSection data={ground} />
                    <AirQualitySection data={ground} />
                  </>
                ) : null
              }
            </Stream>
            <Suspense
              fallback={<p className="panel px-3.5 py-3 text-meta text-ink-2">Checking every source for this page…</p>}
            >
              <PlaceSources place={place} stateCode={stateCode} sectionId={sectionId} path={path} />
            </Suspense>
            <Stream label="About sources" data={ground}>
              {(ground) => (
                <AboutSourcesSection notes={[...(ground ? groundSourceNotes(ground) : []), USNO_API_TWILIGHT_NOTE]} />
              )}
            </Stream>
          </>
        ) : null}
        <PageMapPreview
          mapId={previewMapId}
          lat={place.lat}
          lng={place.lng}
          zoom={hasChallengePeak ? 13 : undefined}
          label={place.name}
          href={
            hasChallengePeak
              ? pagePreviewHref({ mapId: 'backcountry', lat: place.lat, lng: place.lng, zoom: 13 }) ?? undefined
              : undefined
          }
          pins={previewPins}
          lines={previewLines}
        />
      </HubPage>
    </PageWrapper>
  );
}

/** Streams in after the rest of the More tab: it reads every source the other tabs use. */
async function PlaceSources({
  place,
  stateCode,
  sectionId,
  path,
}: {
  place: MountainPlace;
  stateCode: MountainStateCode;
  sectionId: string;
  path: string;
}) {
  const sources = await readPageSources(place, stateCode, sectionId);
  const landHrefs = new Set((await readPlaceGround(place, stateCode, sectionId)).landLinks.map((l) => l.href));
  const tabHref = (tab: PageSourceTab) => (tab === 'forecast' ? path : `${path}?tab=${tab}`);
  return (
    <PageSourcesSection
      sources={{
        ...sources,
        links: sources.links.filter((l) => !landHrefs.has(l.href)),
      }}
      tabHref={tabHref}
    />
  );
}

/**
 * GYX and CAR publish the same recreation text twice: as the REC product and in the
 * allLocations map file. Show the map file only for an office whose REC did not load.
 */
function allLocationsNotInRec(
  allLocations: Awaited<ReturnType<typeof readAllLocationsForPlace>>,
  rec: Awaited<ReturnType<typeof readRecForPlace>>,
) {
  const recOffices = new Set(
    (rec ?? []).filter((r) => r.data && r.status !== 'error').map((r) => r.data!.office as string),
  );
  return (allLocations ?? []).filter((a) => !a.data || !recOffices.has(a.data.office));
}

/** The render callback stays on the server; no source data or functions cross a client boundary. */
function Stream<T>({ label, data, children }: { label: string; data: Promise<T>; children: (data: T) => ReactNode }) {
  return (
    <Suspense fallback={<WeatherLoading label={label} />}>
      <Resolved data={data}>{children}</Resolved>
    </Suspense>
  );
}

async function Resolved<T>({ data, children }: { data: Promise<T>; children: (data: T) => ReactNode }) {
  return children(await data);
}
