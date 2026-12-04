import Link from 'next/link';
import { Card } from '@/components/hub/Card';
import { HubPage } from '@/components/hub/Page';
import { PageMapPreview } from '@/components/map/PageMapPreview';
import PageWrapper from '@/components/ui/PageWrapper';
import { SaltwaterConditions } from '@/components/fishing/SaltwaterConditions';
import { SaltwaterRules } from '@/components/fishing/SaltwaterRules';
import { ShoreMapFrame } from '@/components/fishing/ShoreMapFrame';
import { addCalendarDays, easternDate } from '@/lib/fishing/clock';
import { loadHarborMet, loadHarborWaterLevel } from '@/lib/fishing/coops-ny-harbor-measured';
import { loadMarine, loadWater, loadWind } from '@/lib/fishing/marine';
import { stationFromParam } from '@/lib/fishing/saltwater-place';
import { nearestTideWithin, readingWithinCutoff } from '@/lib/fishing/saltwater-tide-link';
import { skyFor } from '@/lib/fishing/sky';
import { loadTides } from '@/lib/fishing/tides';
import { fishingPreviewPins } from '@/lib/maps/page-preview';

export type SaltwaterSpotInput = {
  name: string;
  kindLabel: string;
  stateLabel: string;
  lat: number;
  lon: number;
  detail: string | null;
  /** NYS DOH water body for the curated eat-safe table, only when the spot is tagged with one. */
  waterId: string | null;
  sourceName: string;
  sourceHref: string;
};

/** A fishing spot's own page: tides, water temp and wind from the nearest stations (named, with miles), marine forecast, rules. */
export async function SaltwaterSpotPage({ spot }: { spot: SaltwaterSpotInput }) {
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  const begin = easternDate(now);
  const end = addCalendarDays(begin, 3);
  const tideLink = nearestTideWithin(spot.lat, spot.lon);
  const tideStation = tideLink ? stationFromParam(tideLink.station) : null;

  const [tideResult, waterResult, windResult, marineResult, harborMetResult, harborWlResult] = await Promise.allSettled([
    tideStation ? loadTides(tideStation.id, begin, end) : Promise.resolve(null),
    loadWater(spot.lat, spot.lon),
    loadWind(spot.lat, spot.lon),
    loadMarine(spot.lat, spot.lon),
    loadHarborMet(spot.lat, spot.lon),
    loadHarborWaterLevel(spot.lat, spot.lon),
  ]);
  const settled = <T,>(result: PromiseSettledResult<T>, what: string): T | null => {
    if (result.status === 'fulfilled') return result.value;
    console.error(`${what} did not load`, spot.name);
    return null;
  };

  return (
    <PageWrapper leaf={spot.name}>
      <HubPage
        title={spot.name}
        eyebrow="Fishing spot"
        subtitle={[spot.kindLabel, spot.stateLabel, spot.detail].filter(Boolean).join(' · ')}
        width="5xl"
      >
        <SaltwaterConditions
          subject="spot"
          tideStation={tideStation}
          tideMiles={tideLink?.miles ?? null}
          tides={settled(tideResult, 'Tide predictions')}
          water={readingWithinCutoff(settled(waterResult, 'Water temperature'))}
          wind={readingWithinCutoff(settled(windResult, 'Wind'))}
          marine={settled(marineResult, 'Marine forecast')}
          sky={skyFor(spot.lat, spot.lon, now)}
          now={now}
          harborMet={settled(harborMetResult, 'Harbor met')}
          harborWaterLevel={settled(harborWlResult, 'Harbor water level')}
        />

        <SaltwaterRules stateLabel={spot.stateLabel} waterId={spot.waterId} now={now} />

        <Card title="Where it is">
          <div className="well bg-white">
            <ShoreMapFrame lat={spot.lat} lon={spot.lon} name={spot.name} />
          </div>
          <p className="mt-3 text-sm">
            <a href={spot.sourceHref} target="_blank" rel="noopener noreferrer" className="font-bold underline">
              {spot.sourceName}
            </a>
          </p>
          <p className="mt-2 text-sm">
            <Link href="/fishing/saltwater" className="underline">All saltwater fishing spots</Link>
          </p>
        </Card>
        <PageMapPreview
          mapId="fishing"
          lat={spot.lat}
          lng={spot.lon}
          label={spot.name}
          pins={fishingPreviewPins(spot.lat, spot.lon)}
        />
      </HubPage>
    </PageWrapper>
  );
}
