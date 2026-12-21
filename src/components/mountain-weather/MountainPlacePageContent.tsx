import { Switcher } from '@/components/hub/Switcher';
import { MountainPlaceForecastCard } from '@/components/mountain-weather/MountainPlaceForecastCard';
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
import { PlaceNwsAlertChip } from '@/components/mountain-weather/PlaceNwsAlertChip';
import { PageSourcesSection } from '@/components/mountain-weather/PageSourcesSection';
import { Suspense, type ReactNode } from 'react';
import { WeatherLoading } from '@/components/mountain-weather/WeatherLoading';
import { BulletinsSection } from '@/components/mountain-weather/BulletinsSection';
import { LiveStationsSection } from '@/components/mountain-weather/LiveStationsSection';
import { SnowLinksSection, SnowSection } from '@/components/mountain-weather/SnowSection';
import { MapsSection } from '@/components/mountain-weather/MapsSection';
import { SkySection } from '@/components/mountain-weather/SkySection';
import {
  AirQualitySection,
  LandAccessSection,
  groundSourceNotes,
} from '@/components/mountain-weather/GroundAccessSection';
import { getMountainSection, getMountainState, type MountainPlace } from '@/lib/mountain-weather/places';
import { readPageSources, type PageSourceTab } from '@/lib/mountain-weather/page-sources';
import type { MountainStateCode } from '@/lib/mountain-weather/slugs';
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
  mountainPlaceTabsFor,
  type MountainPlaceTabId,
} from '@/lib/mountain-weather/mountain-place-tabs';

export type { MountainPlaceTabId } from '@/lib/mountain-weather/mountain-place-tabs';

type ContentProps = {
  catalog: MountainPageCatalog;
  tab: MountainPlaceTabId;
  path: string;
  tabHref: (id: MountainPlaceTabId) => string;
};

/**
 * A mountain place: hero forecast card, tab switcher (optional Snow), then tab panels.
 * Shared by `/places/[slug]` and place-first home.
 */
export async function MountainPlacePageContent({ catalog, tab, path, tabHref }: ContentProps) {
  const { state: stateCode, sectionId, sectionTitle, curated, ...place } = catalog;
  const stateEntry = await getMountainState(stateCode);
  if (!stateEntry) return null;
  const section = curated ? await getMountainSection(stateCode, sectionId) : null;

  const canonicalId = catalog.id;
  const placeTabs = mountainPlaceTabsFor(canonicalId);
  const activeTab = placeTabs.some((t) => t.id === tab) ? tab : 'forecast';
  const bulletinOffice = bulletinOfficeForPlace(place.id)?.office ?? null;
  const skip = Promise.resolve(null);

  const baseline = readNwsGridBaseline(place);
  const avalanche = readPlaceAvalanche(place.id);
  const sky = readPlaceSky(place);
  const mtnPoint = activeTab === 'forecast' ? readMtnPointForPlace(place.id) : skip;
  const rec = activeTab === 'forecast' ? readRecForPlace(place.id) : skip;
  const allLocations = activeTab === 'forecast' ? readAllLocationsForPlace(place.id) : skip;
  const balloon = activeTab === 'forecast' ? readBalloonForPlace(place.id) : skip;
  const bulletins = activeTab === 'forecast' && bulletinOffice ? readOfficeBulletins(bulletinOffice) : skip;
  const mansfieldPack =
    activeTab === 'forecast' || activeTab === 'snow' ? readMansfieldPack(place.id) : skip;
  const live = activeTab === 'now' ? readPlaceLive(place) : skip;
  const ground = activeTab === 'more' ? readPlaceGround(place, stateCode, sectionId) : skip;
  const avg =
    activeTab === 'snow'
      ? avalanche.then((data) => data?.avg ?? readAvgForPlace(place.id))
      : skip;
  const snow = activeTab === 'snow' ? readPlaceSnow(place) : skip;
  const maps = activeTab === 'radar' ? readPlaceMaps(place, { state: stateCode, sectionId }) : skip;
  const unifiedMountain = await mountainForPlaceId(canonicalId);
  const hasChallengePeak = Boolean(unifiedMountain?.peaks.length);
  const nearbyPeaks =
    activeTab === 'more'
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

  return (
    <>
      <Stream label={`${place.name} forecast`} data={Promise.all([baseline, sky])}>
        {([baselineResult, skyData]) => (
          <MountainPlaceForecastCard
            place={place}
            baseline={baselineResult}
            sky={skyData}
            sunMoreHref={activeTab !== 'more' ? `${tabHref('more')}#sun-moon` : null}
          />
        )}
      </Stream>
      <div className="flex flex-wrap items-stretch justify-between gap-2">
        <Switcher
          label="Weather for this place"
          value={activeTab}
          className="min-w-0 flex-1"
          items={placeTabs.map((t) => ({
            id: t.id,
            label: t.label,
            icon: t.icon,
            href: tabHref(t.id),
          }))}
        />
        <Stream label="Weather alerts" data={baseline}>
          {(baselineResult) =>
            baselineResult.data?.hazards?.length ? (
              <PlaceNwsAlertChip hazards={baselineResult.data.hazards} />
            ) : null
          }
        </Stream>
      </div>
      {activeTab === 'more' ? <DerivedPeakLinksCard title="Nearby peaks" peaks={nearbyPeaks} /> : null}
      {activeTab === 'forecast' ? <ForecastTabIntro /> : null}
      {activeTab === 'forecast' ? (
        <>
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

      {activeTab === 'now' ? (
        <div id="live" className="scroll-mt-20 space-y-4">
          <Stream label="Live readings" data={live}>
            {(live) => (live ? <LiveStationsSection data={live} place={place} /> : null)}
          </Stream>
        </div>
      ) : null}

      {activeTab === 'snow' ? (
        <div id="snow" className="scroll-mt-20 space-y-4">
          <Stream label="Snow" data={Promise.all([snow, mansfieldPack, avalanche])}>
            {([snowData, mansfieldPackData, avalancheData]) =>
              snowData ? (
                <SnowSection
                  data={snowData}
                  place={place}
                  avalanche={avalancheData}
                  adirondackPlace={sectionId === 'adirondack-high-peaks'}
                  mansfield={
                    place.id === 'mount-mansfield' ? (
                      <MansfieldPackSection pack={mansfieldPackData} part="snow" />
                    ) : null
                  }
                />
              ) : (
                <MansfieldPackSection pack={mansfieldPackData} part="snow" />
              )
            }
          </Stream>
          <Stream label="Avalanche weather guidance" data={avg}>
            {(avgRows) => <AvgForecastSection results={avgRows} sectionId="avalanche-weather-guidance" />}
          </Stream>
          <Stream label="Snow links" data={snow}>
            {(snowData) => (snowData ? <SnowLinksSection data={snowData} /> : null)}
          </Stream>
        </div>
      ) : null}

      {activeTab === 'radar' ? (
        <Stream label="Radar" data={maps}>
          {(maps) => (maps ? <MapsSection data={maps} place={place} /> : null)}
        </Stream>
      ) : null}

      {activeTab === 'more' ? (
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
            <PlaceSources place={place} stateCode={stateCode} sectionId={sectionId} tabHref={tabHref} />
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
    </>
  );
}

async function PlaceSources({
  place,
  stateCode,
  sectionId,
  tabHref,
}: {
  place: MountainPlace;
  stateCode: MountainStateCode;
  sectionId: string;
  tabHref: (tab: MountainPlaceTabId) => string;
}) {
  const sources = await readPageSources(place, stateCode, sectionId);
  const landHrefs = new Set((await readPlaceGround(place, stateCode, sectionId)).landLinks.map((l) => l.href));
  const sourcesTabHref = (tab: PageSourceTab) => {
    if (tab === 'forecast') return tabHref('forecast');
    if (tab === 'live') return `${tabHref('now')}#live`;
    if (tab === 'snow') return tabHref('snow');
    if (tab === 'radar') return tabHref('radar');
    return tabHref('more');
  };
  return (
    <PageSourcesSection
      sources={{
        ...sources,
        links: sources.links.filter((l) => !landHrefs.has(l.href)),
      }}
      tabHref={sourcesTabHref}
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