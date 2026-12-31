import { PlaceConditionsAlertsStrip } from '@/components/mountain-weather/PlaceConditionsAlertsStrip';
import { ForecastDashboardCard } from '@/components/mountain-weather/smart-card/ForecastDashboardCard';
import { SnowDashboardCard } from '@/components/mountain-weather/smart-card/SnowDashboardCard';
import { PlaceLegacyTabScroll } from '@/components/mountain-weather/PlaceLegacyTabScroll';
import { PlaceMoreLinksSection } from '@/components/mountain-weather/PlaceMoreLinksSection';
import { Suspense, type ReactNode } from 'react';
import { WeatherLoading } from '@/components/mountain-weather/WeatherLoading';
import { PlaceHighlights } from './PlaceHighlights';
import { PlaceLiveSection } from '@/components/mountain-weather/PlaceLiveSection';
import { readPlaceLiveSection } from '@/lib/mountain-weather/read-place-live-section';
import { getMountainSection, getMountainState } from '@/lib/mountain-weather/places';
import { readPageSources } from '@/lib/mountain-weather/page-sources';
import { placeLinkBuckets } from '@/lib/mountain-weather/place-also-see';
import { readAvgForPlace } from '@/lib/mountain-weather/read-place-avg';
import { readAllLocationsForPlace, readRecForPlace } from '@/lib/mountain-weather/read-place-rec';
import { bulletinOfficeForPlace } from '@/lib/mountain-weather/bulletin-bindings';
import { readOfficeBulletins } from '@/lib/mountain-weather/read-office-bulletins';
import { readMansfieldPack } from '@/lib/mountain-weather/read-mansfield-pack';
import { readPlaceAvalanche } from '@/lib/mountain-weather/read-place-avalanche';
import { readPlaceSnow } from '@/lib/mountain-weather/read-place-snow';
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
  selector: ReactNode;
  /** Phones only: the Conditions tabs, under the title in the green band. */
  phoneTabs?: ReactNode;
  catalog: MountainPageCatalog;
  tab: MountainPlaceTabId;
  path: string;
  tabHref: (id: MountainPlaceTabId) => string;
};

/**
 * Unified single-page mountain place layout.
 * Shared by `/places/[slug]` and place-first home.
 */
export async function MountainPlacePageContent({ selector, phoneTabs, catalog, tab, path, tabHref }: ContentProps) {
  const { state: stateCode, sectionId, curated, ...place } = catalog;
  const stateEntry = await getMountainState(stateCode);
  if (!stateEntry) return null;
  if (curated) await getMountainSection(stateCode, sectionId);

  const canonicalId = catalog.id;
  const showSnow = placeShowsSnowTab(canonicalId);
  const bulletinOffice = bulletinOfficeForPlace(place.id)?.office ?? null;

  const baseline = readNwsGridBaseline(place);
  const sky = readPlaceSky(place);
  const live = readPlaceLiveSection({ place, stateCode, sectionId, showSnow });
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

  const pageExtrasPromise = Promise.all([ground, readPageSources(place, stateCode, sectionId), showSnow ? snow : Promise.resolve(null)]).then(
    ([groundData, sources, snowData]) => {
      const landLinks = groundData?.landLinks.map((l) => ({ href: l.href, label: l.label })) ?? [];
      const buckets = placeLinkBuckets(stateCode, sectionId, place, snowData, landLinks);
      return { groundData, sources, buckets };
    },
  );

  return (
    <>
      <PlaceLegacyTabScroll tab={tab} />
      <header className="page-hero">
        <div className="mx-auto w-full max-w-6xl px-4 py-3.5">
          {selector}
          {phoneTabs ? <div className="mt-3 md:hidden">{phoneTabs}</div> : null}
        </div>
      </header>
      <div className="mx-auto w-full max-w-6xl space-y-3 px-3 pb-12 pt-3 sm:px-4 md:space-y-5 md:pt-5">
        <Suspense fallback={null}>
          <Resolved data={baseline}>
            {(baselineResult) =>
              baselineResult.data?.hazards?.length ? (
                <PlaceConditionsAlertsStrip hazards={baselineResult.data.hazards} />
              ) : null
            }
          </Resolved>
        </Suspense>
        <section id="forecast-dashboard" className="place-overview panel grid min-w-0 scroll-mt-20 grid-cols-1 gap-x-5 sm:pt-2 lg:has-[aside]:grid-cols-2 xl:has-[aside]:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          <Suspense fallback={null}>
            <Resolved data={live}>{(bundle) => <PlaceHighlights bundle={bundle} place={place} />}</Resolved>
          </Suspense>

          <Stream
            label="Forecast dashboard"
            data={Promise.all([
              baseline,
              sky,
              bulletins,
              rec,
              allLocationsPromise,
              mtnPoint,
              mansfieldPack,
              modelAmounts,
              pageExtrasPromise,
            ])}
          >
            {([
              baselineResult,
              skyData,
              bulletinsData,
              recData,
              allFiltered,
              mtnPointData,
              mansfieldData,
              modelAmountsData,
              pageExtras,
            ]) => (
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
                sourceRows={pageExtras.sources.rows}
                alsoSee={pageExtras.buckets.forecastAlsoSee}
              />
            )}
          </Stream>
        </section>

        <Stream label="Live readings" data={live}>
          {(bundle) => (
            <div className="panel">
              <PlaceLiveSection
                bundle={bundle}
                mapPlace={place}
              />
            </div>
          )}
        </Stream>

        {showSnow ? (
          <Stream label="Snow" data={Promise.all([snow, mansfieldPack, avalanche, avg, pageExtrasPromise])}>
            {([snowData, mansfieldPackData, avalancheData, avgRows, pageExtras]) =>
              snowData ? (
                <SnowDashboardCard
                  data={snowData}
                  place={place}
                  sectionId={sectionId}
                  avalanche={avalancheData}
                  avgRows={avgRows}
                  mansfieldPack={mansfieldPackData}
                  hideStationList
                  sourceRows={pageExtras.sources.rows}
                  alsoSee={pageExtras.buckets.snowAlsoSee}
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
        />

        <Stream label="More links and peaks" data={pageExtrasPromise}>
          {({ groundData, buckets }) => (
            <PlaceMoreLinksSection peaks={nearbyPeaks} links={buckets.moreLinks} data={groundData} />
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