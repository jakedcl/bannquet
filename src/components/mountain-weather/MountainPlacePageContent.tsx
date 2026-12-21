import Link from 'next/link';
import { PlaceFactsSection } from '@/components/mountain-weather/PlaceFactsSection';
import { PlaceConditionsAlertsStrip } from '@/components/mountain-weather/PlaceConditionsAlertsStrip';
import { ForecastDashboardCard } from '@/components/mountain-weather/smart-card/ForecastDashboardCard';
import { ForecastBriefingSection } from '@/components/mountain-weather/smart-card/ForecastBriefingSection';
import { SnowDashboardCard } from '@/components/mountain-weather/smart-card/SnowDashboardCard';
import { MapsSection } from '@/components/mountain-weather/MapsSection';
import { MoreTabBento } from '@/components/mountain-weather/smart-card/MoreTabBento';
import { PlaceLegacyTabScroll } from '@/components/mountain-weather/PlaceLegacyTabScroll';
import { Suspense, type ReactNode } from 'react';
import { WeatherLoading } from '@/components/mountain-weather/WeatherLoading';
import { LiveStationsSection } from '@/components/mountain-weather/LiveStationsSection';
import { SkySection } from '@/components/mountain-weather/SkySection';
import { AirQualitySection, LandAccessSection } from '@/components/mountain-weather/GroundAccessSection';
import { getMountainSection, getMountainState, type MountainPlace } from '@/lib/mountain-weather/places';
import { readPageSources, type PageSourceTab } from '@/lib/mountain-weather/page-sources';
import type { MountainStateCode } from '@/lib/mountain-weather/slugs';
import { readAvgForPlace } from '@/lib/mountain-weather/read-place-avg';
import { readAllLocationsForPlace, readRecForPlace } from '@/lib/mountain-weather/read-place-rec';
import { bulletinOfficeForPlace } from '@/lib/mountain-weather/bulletin-bindings';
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
import { DerivedPeakLinksCard } from '@/components/cross-links/DerivedNearbyCard';
import { mountainForPlaceId } from '@/lib/mountains';
import type { MountainPageCatalog } from '@/lib/mountains/mountain-page-catalog';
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
import { peaksNearPoint } from '@/lib/pin-derived-near';
import { PageMapPreview } from '@/components/map/PageMapPreview';
import {
  mountainPlaceIsMoreView,
  type MountainPlaceTabId,
} from '@/lib/mountain-weather/mountain-place-tabs';
import { placeShowsSnowTab } from '@/lib/mountain-weather/place-snow-tab';

export type { MountainPlaceTabId } from '@/lib/mountain-weather/mountain-place-tabs';

type ContentProps = {
  catalog: MountainPageCatalog;
  tab: MountainPlaceTabId;
  path: string;
  tabHref: (id: MountainPlaceTabId) => string;
};

/**
 * Unified zero-tab mountain place page (main stack + optional More view).
 * Shared by `/places/[slug]` and place-first home.
 */
export async function MountainPlacePageContent({ catalog, tab, path, tabHref }: ContentProps) {
  const { state: stateCode, sectionId, sectionTitle, curated, ...place } = catalog;
  const stateEntry = await getMountainState(stateCode);
  if (!stateEntry) return null;
  const section = curated ? await getMountainSection(stateCode, sectionId) : null;

  const canonicalId = catalog.id;
  const showMore = mountainPlaceIsMoreView(tab);
  const mainPath = tabHref('forecast');
  const sunMoreHref = showMore ? null : tabHref('more');
  const showSnow = placeShowsSnowTab(canonicalId);
  const bulletinOffice = bulletinOfficeForPlace(place.id)?.office ?? null;
  const skip = Promise.resolve(null);

  const baseline = readNwsGridBaseline(place);
  const sky = readPlaceSky(place);
  const avalanche = readPlaceAvalanche(place.id);

  const mtnPoint = showMore ? skip : readMtnPointForPlace(place.id);
  const rec = showMore ? skip : readRecForPlace(place.id);
  const allLocations = showMore ? skip : readAllLocationsForPlace(place.id);
  const bulletins = showMore ? skip : bulletinOffice ? readOfficeBulletins(bulletinOffice) : skip;
  const mansfieldPack = showMore ? skip : readMansfieldPack(place.id);
  const live = showMore ? skip : readPlaceLive(place);
  const snow = showMore || !showSnow ? skip : readPlaceSnow(place);
  const avg =
    showMore || !showSnow
      ? skip
      : avalanche.then((data) => data?.avg ?? readAvgForPlace(place.id));
  const maps = showMore ? skip : readPlaceMaps(place, { state: stateCode, sectionId });

  const unifiedMountain = await mountainForPlaceId(canonicalId);
  const hasChallengePeak = Boolean(unifiedMountain?.peaks.length);
  const nearbyPeaks =
    showMore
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

  if (showMore) {
    return (
      <>
        <p className="mb-2">
          <Link href={mainPath} className="text-sm font-bold text-brand underline underline-offset-2">
            ← Back to {place.name}
          </Link>
        </p>
        <Suspense fallback={<WeatherLoading label="More" />}>
          <MoreResolved
            place={place}
            stateCode={stateCode}
            sectionId={sectionId}
            mainPath={mainPath}
            stateName={stateEntry.name}
            sectionTitle={section?.title ?? sectionTitle}
            nearbyPeaks={nearbyPeaks}
            ground={readPlaceGround(place, stateCode, sectionId)}
            sky={sky}
          />
        </Suspense>
      </>
    );
  }

  const allLocationsPromise = Promise.all([allLocations, rec]).then(([allLocationsData, recData]) =>
    allLocationsNotInRec(allLocationsData, recData),
  );

  return (
    <>
      <PlaceLegacyTabScroll tab={tab} />
      <div className="space-y-3">
        <Stream label="Place alerts" data={baseline}>
          {(baselineResult) =>
            baselineResult.data?.hazards?.length ? (
              <PlaceConditionsAlertsStrip hazards={baselineResult.data.hazards} />
            ) : null
          }
        </Stream>

        <Stream label="Forecast dashboard" data={Promise.all([baseline, sky])}>
          {([baselineResult, skyData]) => (
            <ForecastDashboardCard place={place} baseline={baselineResult} sky={skyData} sunMoreHref={sunMoreHref} />
          )}
        </Stream>

        <section id="live" className="panel scroll-mt-20">
          <header className="border-b border-hairline px-2.5 py-2 sm:px-3 sm:py-2.5">
            <h2 className="font-heading text-tag font-bold uppercase tracking-wide text-ink-2">Live stations &amp; webcams</h2>
          </header>
          <div className="px-0 py-0 sm:px-0">
            <Stream
              label="Live readings"
              data={showSnow ? Promise.all([live, snow]) : Promise.all([live, Promise.resolve(null)])}
            >
              {([liveData, snowData]) =>
                liveData ? (
                  <LiveStationsSection
                    data={liveData}
                    place={place}
                    snowGroundRows={snowData?.onTheGround}
                    nohrscTableUrl={snowData?.nohrscTableUrl}
                  />
                ) : null
              }
            </Stream>
          </div>
        </section>

        {showSnow ? (
          <Stream label="Snow" data={Promise.all([snow, mansfieldPack, avalanche, avg])}>
            {([snowData, mansfieldPackData, avalancheData, avgRows]) =>
              snowData ? (
                <SnowDashboardCard
                  data={snowData}
                  place={place}
                  avalanche={avalancheData}
                  avgRows={avgRows}
                  mansfieldPack={mansfieldPackData}
                  hideStationList
                />
              ) : null
            }
          </Stream>
        ) : null}

        <section id="radar" className="panel scroll-mt-20">
          <Stream label="Radar" data={maps}>
            {(mapsData) => (mapsData ? <MapsSection data={mapsData} place={place} flatLayout /> : null)}
          </Stream>
        </section>

        <Stream
          label="Forecaster briefing"
          data={Promise.all([bulletins, rec, allLocationsPromise, mtnPoint, mansfieldPack])}
        >
          {([bulletinsData, recData, allFiltered, mtnPointData, mansfieldData]) => (
            <ForecastBriefingSection
              placeName={place.name}
              placeElevationFt={place.elevationFt}
              bulletins={bulletinsData}
              rec={recData}
              allLocationsFiltered={allFiltered}
              mtnPoint={mtnPointData}
              mansfieldPack={mansfieldData}
            />
          )}
        </Stream>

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
      </div>
    </>
  );
}

async function MoreResolved({
  place,
  stateCode,
  sectionId,
  mainPath,
  stateName,
  sectionTitle,
  nearbyPeaks,
  ground,
  sky,
}: {
  place: MountainPlace;
  stateCode: MountainStateCode;
  sectionId: string;
  mainPath: string;
  stateName: string;
  sectionTitle: string;
  nearbyPeaks: Awaited<ReturnType<typeof peaksNearPoint>>;
  ground: Promise<Awaited<ReturnType<typeof readPlaceGround>>>;
  sky: ReturnType<typeof readPlaceSky>;
}) {
  const sources = await readPageSources(place, stateCode, sectionId);
  const [groundData, skyData] = await Promise.all([ground, sky]);
  const landHrefs = new Set(groundData?.landLinks.map((l) => l.href) ?? []);
  const sourcesTabHref = (t: PageSourceTab) => {
    if (t === 'forecast') return mainPath;
    if (t === 'live') return `${mainPath}#live`;
    if (t === 'snow') return `${mainPath}#snow`;
    if (t === 'radar') return `${mainPath}#radar`;
    return `${mainPath}?tab=more`;
  };
  return (
    <MoreTabBento
      sunMoon={<SkySection data={skyData} />}
      facts={<PlaceFactsSection place={place} stateName={stateName} sectionTitle={sectionTitle} />}
      nearbyPeaks={nearbyPeaks.length ? <DerivedPeakLinksCard title="Nearby peaks" peaks={nearbyPeaks} /> : null}
      airQuality={groundData ? <AirQualitySection data={groundData} /> : <p className="text-sm text-ink-2">—</p>}
      landAccess={groundData ? <LandAccessSection data={groundData} /> : <p className="text-sm text-ink-2">—</p>}
      sources={{
        ...sources,
        links: sources.links.filter((l) => !landHrefs.has(l.href)),
      }}
      sourcesTabHref={sourcesTabHref}
    />
  );
}

function allLocationsNotInRec(
  allLocations: Awaited<ReturnType<typeof readAllLocationsForPlace>>,
  rec: Awaited<ReturnType<typeof readRecForPlace>>,
) {
  const recOffices = new Set(
    (rec ?? []).filter((r) => r.data && r.status !== 'error').map((r) => r.data!.office as string),
  );
  return (allLocations ?? []).filter((a) => !a.data || !recOffices.has(a.data.office));
}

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