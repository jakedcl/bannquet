import { PlaceConditionsAlertsStrip } from '@/components/mountain-weather/PlaceConditionsAlertsStrip';
import { ForecastDashboardCard } from '@/components/mountain-weather/smart-card/ForecastDashboardCard';
import { SnowDashboardCard } from '@/components/mountain-weather/smart-card/SnowDashboardCard';
import { PlaceLegacyTabScroll } from '@/components/mountain-weather/PlaceLegacyTabScroll';
import { PlaceLandAccessSection } from '@/components/mountain-weather/PlaceLandAccessSection';
import { PlaceNearbyPeaksSection } from '@/components/mountain-weather/PlaceNearbyPeaksSection';
import { PlacePageSourcesFooter } from '@/components/mountain-weather/PlacePageSourcesFooter';
import { Suspense, type ReactNode } from 'react';
import { WeatherLoading } from '@/components/mountain-weather/WeatherLoading';
import { PlaceLiveSection } from '@/components/mountain-weather/PlaceLiveSection';
import { readPlaceLiveSection } from '@/lib/mountain-weather/read-place-live-section';
import { getMountainSection, getMountainState } from '@/lib/mountain-weather/places';
import { readPageSources, type PageSourceTab } from '@/lib/mountain-weather/page-sources';
import { readAvgForPlace } from '@/lib/mountain-weather/read-place-avg';
import { readAllLocationsForPlace, readRecForPlace } from '@/lib/mountain-weather/read-place-rec';
import { bulletinOfficeForPlace } from '@/lib/mountain-weather/bulletin-bindings';
import { readOfficeBulletins } from '@/lib/mountain-weather/read-office-bulletins';
import { readMansfieldPack } from '@/lib/mountain-weather/read-mansfield-pack';
import { readPlaceAvalanche } from '@/lib/mountain-weather/read-place-avalanche';
import { readPlaceSnow } from '@/lib/mountain-weather/read-place-snow';
import { placeSnowMoreResourceLinks } from '@/lib/mountain-weather/snow-more-resource-links';
import { readMtnPointForPlace } from '@/lib/mountain-weather/read-mtn-point';
import { readNwsGridBaseline } from '@/lib/mountain-weather/readers/nws-grid-baseline';
import { readPlaceModelAmounts } from '@/lib/mountain-weather/read-place-model-amounts';
import { readPlaceSky } from '@/lib/mountain-weather/read-place-sky';
import { readPlaceGround } from '@/lib/mountain-weather/read-place-ground';
import { mountainForPlaceId } from '@/lib/mountains';
import type { MountainPageCatalog } from '@/lib/mountains/mountain-page-catalog';
import {
  marksFromMapData,
  pagePreviewHref,
  type PagePreviewMapId,
} from '@/lib/maps/page-preview';
import { backcountryPreviewPins, weatherPreviewPins } from '@/lib/maps/page-preview.server';
import { getViewer } from '@/app/sign-in/actions';
import { isDatabaseConfigured } from '@/db';
import { loadMapDataNear } from '@/lib/posts';
import { peaksNearPoint } from '@/lib/pin-derived-near';
import { PageMapPreview } from '@/components/map/PageMapPreview';
import type { MountainPlaceTabId } from '@/lib/mountain-weather/mountain-place-tabs';
import { placeShowsSnowTab } from '@/lib/mountain-weather/place-snow-tab';

export type { MountainPlaceTabId } from '@/lib/mountain-weather/mountain-place-tabs';

type ContentProps = {
  catalog: MountainPageCatalog;
  tab: MountainPlaceTabId;
  path: string;
  tabHref: (id: MountainPlaceTabId) => string;
};

/**
 * Unified single-page mountain place layout.
 * Shared by `/places/[slug]` and place-first home.
 */
export async function MountainPlacePageContent({ catalog, tab, path, tabHref }: ContentProps) {
  const { state: stateCode, sectionId, curated, ...place } = catalog;
  const stateEntry = await getMountainState(stateCode);
  if (!stateEntry) return null;
  if (curated) await getMountainSection(stateCode, sectionId);

  const canonicalId = catalog.id;
  const mainPath = tabHref('forecast');
  const showSnow = placeShowsSnowTab(canonicalId);
  const bulletinOffice = bulletinOfficeForPlace(place.id)?.office ?? null;

  const baseline = readNwsGridBaseline(place);
  const sky = readPlaceSky(place);
  const modelAmounts = readPlaceModelAmounts(place.id);
  const avalanche = readPlaceAvalanche(place.id);
  const ground = readPlaceGround(place, stateCode, sectionId);

  const mtnPoint = readMtnPointForPlace(place.id);
  const rec = readRecForPlace(place.id);
  const allLocations = readAllLocationsForPlace(place.id);
  const bulletins = bulletinOffice ? readOfficeBulletins(bulletinOffice) : Promise.resolve(null);
  const mansfieldPack = readMansfieldPack(place.id);
  const snow = showSnow ? readPlaceSnow(place) : Promise.resolve(null);
  const avg = showSnow ? avalanche.then((data) => data?.avg ?? readAvgForPlace(place.id)) : Promise.resolve(null);

  const unifiedMountain = await mountainForPlaceId(canonicalId);
  const hasChallengePeak = Boolean(unifiedMountain?.peaks.length);
  const nearbyPeaks = (await peaksNearPoint(place.lat, place.lng)).filter((peak) => peak.href !== path);

  const viewer = await getViewer();
  const dbReady = isDatabaseConfigured();
  let previewMapId: PagePreviewMapId = 'weather';
  let previewPins = await weatherPreviewPins(place.lat, place.lng);
  let previewLines: ReturnType<typeof marksFromMapData>['lines'] = [];
  if (hasChallengePeak) {
    previewMapId = 'backcountry';
    previewPins = await backcountryPreviewPins(place.lat, place.lng);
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

  const allLocationsPromise = Promise.all([allLocations, rec]).then(([allLocationsData, recData]) =>
    allLocationsNotInRec(allLocationsData, recData),
  );

  const sourcesPromise = Promise.all([ground, readPageSources(place, stateCode, sectionId)]).then(
    ([groundData, sources]) => {
      const landHrefs = new Set(groundData?.landLinks.map((l) => l.href) ?? []);
      return {
        groundData,
        sources: { ...sources, links: sources.links.filter((l) => !landHrefs.has(l.href)) },
      };
    },
  );

  const sourcesTabHref = (t: PageSourceTab) => {
    if (t === 'live') return `${mainPath}#live`;
    if (t === 'snow') return `${mainPath}#snow`;
    if (t === 'radar') return `${mainPath}#radar`;
    return mainPath;
  };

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

        <Stream
          label="Forecast dashboard"
          data={Promise.all([baseline, sky, bulletins, rec, allLocationsPromise, mtnPoint, mansfieldPack, modelAmounts])}
        >
          {([baselineResult, skyData, bulletinsData, recData, allFiltered, mtnPointData, mansfieldData, modelAmountsData]) => (
            <ForecastDashboardCard
              place={place}
              baseline={baselineResult}
              sky={skyData}
              bulletins={bulletinsData}
              rec={recData}
              allLocationsFiltered={allFiltered}
              mtnPoint={mtnPointData}
              mansfieldPack={mansfieldData}
              modelAmounts={modelAmountsData?.data ?? null}
            />
          )}
        </Stream>

        <Stream
          label="Live readings"
          data={readPlaceLiveSection({
            place,
            stateCode,
            sectionId,
            showSnow,
          })}
        >
          {(bundle) => <PlaceLiveSection bundle={bundle} place={place} mapPlace={place} />}
        </Stream>

        {showSnow ? (
          <Stream label="Snow" data={Promise.all([snow, mansfieldPack, avalanche, avg])}>
            {([snowData, mansfieldPackData, avalancheData, avgRows]) =>
              snowData ? (
                <SnowDashboardCard
                  data={snowData}
                  place={place}
                  sectionId={sectionId}
                  avalanche={avalancheData}
                  avgRows={avgRows}
                  mansfieldPack={mansfieldPackData}
                  hideStationList
                />
              ) : null
            }
          </Stream>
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
          layoutReserve={false}
        />

        <Stream
          label="Land and sources"
          data={Promise.all([sourcesPromise, showSnow ? snow : Promise.resolve(null)]).then(
            ([{ groundData, sources }, snowData]) => {
              const seen = new Set([
                ...(groundData?.landLinks.map((l) => l.href) ?? []),
                ...sources.links.map((l) => l.href),
              ]);
              const snowLinks = snowData
                ? placeSnowMoreResourceLinks(snowData).filter((link) => {
                    if (seen.has(link.href)) return false;
                    seen.add(link.href);
                    return true;
                  })
                : [];
              return { groundData, sources, snowLinks };
            },
          )}
        >
          {({ groundData, sources, snowLinks }) => (
            <>
              <PlaceLandAccessSection data={groundData} usefulLinks={sources.links} snowLinks={snowLinks} />
              <PlaceNearbyPeaksSection peaks={nearbyPeaks} />
              <PlacePageSourcesFooter sources={sources} tabHref={sourcesTabHref} />
            </>
          )}
        </Stream>
      </div>
    </>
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