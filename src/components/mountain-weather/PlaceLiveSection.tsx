import { Notice } from '@/components/hub/Notice';
import { LiveStationsSection } from '@/components/mountain-weather/LiveStationsSection';
import { PlaceLiveSectionErrorBoundary } from '@/components/mountain-weather/PlaceLiveSectionErrorBoundary';
import type { PlaceLiveSectionData } from '@/lib/mountain-weather/read-place-live-section';
import type { MountainPlace } from '@/lib/mountain-weather/places';
import type { PlaceMapsData } from '@/lib/mountain-weather/map-types';
import type { QuestionSection } from '@/lib/mountain-weather/official-maps/product-defs';
import type { OfficialMapCard } from '@/lib/mountain-weather/official-maps/types';

function emptyMapSections(): Record<QuestionSection, OfficialMapCard[]> {
  return { falling: [], coming: [], ground: [], sky: [], 'long-range': [] };
}

function emptyPlaceMapsData(): PlaceMapsData {
  return {
    radarMosaic: null,
    radarSite: null,
    radarSiteId: null,
    goesColor: null,
    goesGeocolorLoop: null,
    goesGlm: null,
    nohrscSnowDepth: null,
    alerts: {
      status: 'error',
      data: null,
      issuedAt: null,
      validFrom: null,
      validTo: null,
      sourceUrl: '',
      error: 'unavailable',
    },
    outlooks: [],
    spcImages: [],
    officialMaps: {
      mainBySection: emptyMapSections(),
      moreBySection: emptyMapSections(),
      failedProductIds: [],
      resolvedAt: new Date().toISOString(),
    },
  };
}

export function PlaceLiveSection({
  bundle,
  place,
  mapPlace,
}: {
  bundle: PlaceLiveSectionData;
  place: { isBase: boolean };
  mapPlace: MountainPlace;
}) {
  const partial = Boolean(bundle.liveError || bundle.snowError || bundle.mapsError);

  if (!bundle.live) {
    return (
      <Notice tone="warn">
        Live readings could not load right now. Forecast and snow on this page are unchanged — try again in a minute.
      </Notice>
    );
  }

  const mapsData = bundle.mapsData ?? emptyPlaceMapsData();

  return (
    <PlaceLiveSectionErrorBoundary>
      {partial ? (
        <Notice className="mx-0 mb-2 rounded-none border-x-0">
          Some live feeds were slow or unavailable; showing what we could load.
        </Notice>
      ) : null}
      <LiveStationsSection
        data={bundle.live}
        place={place}
        mapPlace={mapPlace}
        mapsData={mapsData}
        snowGroundRows={bundle.snowGroundRows}
      />
    </PlaceLiveSectionErrorBoundary>
  );
}