import { Switcher } from '@/components/hub/Switcher';
import { PlaceFactsSection } from '@/components/mountain-weather/PlaceFactsSection';
import { PlaceConditionsAlertsStrip } from '@/components/mountain-weather/PlaceConditionsAlertsStrip';
import { ForecastDashboardCard } from '@/components/mountain-weather/smart-card/ForecastDashboardCard';
import { MountainPlaceForecastStrip } from '@/components/mountain-weather/smart-card/MountainPlaceForecastStrip';
import { SnowDashboardCard } from '@/components/mountain-weather/smart-card/SnowDashboardCard';
import { RadarUnifiedViewer } from '@/components/mountain-weather/smart-card/RadarViewerPanels';
import { MoreTabBento } from '@/components/mountain-weather/smart-card/MoreTabBento';
import { Suspense, type ReactNode } from 'react';
import { WeatherLoading } from '@/components/mountain-weather/WeatherLoading';
import { LiveStationsSection } from '@/components/mountain-weather/LiveStationsSection';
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
 * Mountain place tabs with unified smart-card dashboards per tab.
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
  const sunMoreHref = activeTab !== 'more' ? `${tabHref('more')}#sun-moon` : null;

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
      {activeTab !== 'forecast' ? (
        <Stream label={`${place.name} forecast`} data={Promise.all([baseline, sky])}>
          {([baselineResult, skyData]) => (
            <MountainPlaceForecastStrip
              place={place}
              baseline={baselineResult}
              sky={skyData}
              sunMoreHref={sunMoreHref}
              forecastHref={tabHref('forecast')}
            />
          )}
        </Stream>
      ) : null}
      <Switcher
        label="Weather for this place"
        value={activeTab}
        items={placeTabs.map((t) => ({
          id: t.id,
          label: t.label,
          icon: t.icon,
          href: tabHref(t.id),
        }))}
      />
      {activeTab === 'forecast' ? (
        <>
          <Stream label="Place alerts" data={baseline}>
            {(baselineResult) =>
              baselineResult.data?.hazards?.length ? (
                <PlaceConditionsAlertsStrip hazards={baselineResult.data.hazards} />
              ) : null
            }
          </Stream>
          <Stream
            label="Forecast dashboard"
            data={Promise.all([baseline, sky, rec, allLocations, mtnPoint, mansfieldPack, bulletins, balloon])}
          >
            {([baselineResult, skyData, recData, allLocationsData, mtnPointData, mansfieldData, bulletinsData, balloonData]) => (
              <ForecastDashboardCard
                place={place}
                baseline={baselineResult}
                sky={skyData}
                sunMoreHref={sunMoreHref}
                rec={recData}
                allLocations={allLocationsData}
                mtnPoint={mtnPointData}
                mansfieldPack={mansfieldData}
                bulletins={bulletinsData}
                balloon={balloonData}
                allLocationsFiltered={allLocationsNotInRec(allLocationsData, recData)}
              />
            )}
          </Stream>
        </>
      ) : null}

      {activeTab === 'now' ? (
        <div id="live" className="scroll-mt-20">
          <Stream label="Live readings" data={live}>
            {(liveData) => (liveData ? <LiveStationsSection data={liveData} place={place} /> : null)}
          </Stream>
        </div>
      ) : null}

      {activeTab === 'snow' ? (
        <Stream label="Snow" data={Promise.all([snow, mansfieldPack, avalanche, avg])}>
          {([snowData, mansfieldPackData, avalancheData, avgRows]) =>
            snowData ? (
              <SnowDashboardCard
                data={snowData}
                place={place}
                avalanche={avalancheData}
                avgRows={avgRows}
                mansfieldPack={mansfieldPackData}
                adirondackPlace={sectionId === 'adirondack-high-peaks'}
              />
            ) : null
          }
        </Stream>
      ) : null}

      {activeTab === 'radar' ? (
        <Stream label="Radar" data={maps}>
          {(mapsData) => (mapsData ? <RadarUnifiedViewer data={mapsData} place={place} /> : null)}
        </Stream>
      ) : null}

      {activeTab === 'more' ? (
        <Suspense fallback={<WeatherLoading label="More" />}>
          <MoreResolved
            place={place}
            stateCode={stateCode}
            sectionId={sectionId}
            tabHref={tabHref}
            stateName={stateEntry.name}
            sectionTitle={section?.title ?? sectionTitle}
            nearbyPeaks={nearbyPeaks}
            ground={readPlaceGround(place, stateCode, sectionId)}
            sky={sky}
          />
        </Suspense>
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

async function MoreResolved({
  place,
  stateCode,
  sectionId,
  tabHref,
  stateName,
  sectionTitle,
  nearbyPeaks,
  ground,
  sky,
}: {
  place: MountainPlace;
  stateCode: MountainStateCode;
  sectionId: string;
  tabHref: (tab: MountainPlaceTabId) => string;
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
    if (t === 'forecast') return tabHref('forecast');
    if (t === 'live') return `${tabHref('now')}#live`;
    if (t === 'snow') return tabHref('snow');
    if (t === 'radar') return tabHref('radar');
    return tabHref('more');
  };
  const notes = [...(groundData ? groundSourceNotes(groundData) : []), USNO_API_TWILIGHT_NOTE];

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
      sourceNotes={notes}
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