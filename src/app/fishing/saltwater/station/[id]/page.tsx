import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Card } from '@/components/hub/Card';
import { HubPage } from '@/components/hub/Page';
import PageWrapper from '@/components/ui/PageWrapper';
import { SaltwaterConditions } from '@/components/fishing/SaltwaterConditions';
import { addCalendarDays, easternDate } from '@/lib/fishing/clock';
import { loadHarborMet, loadHarborWaterLevel } from '@/lib/fishing/coops-ny-harbor-measured';
import { coopsStationHref } from '@/lib/fishing/coops-tide-catalog';
import { loadMarine, loadWater, loadWind } from '@/lib/fishing/marine';
import {
  instrumentKind,
  instrumentStatement,
  instrumentSubtitle,
} from '@/lib/fishing/saltwater-instruments';
import { shoreSpotsNear } from '@/lib/fishing/saltwater-nearby-shore';
import { stationFromParam, titleCaseName } from '@/lib/fishing/saltwater-place';
import { readingWithinCutoff } from '@/lib/fishing/saltwater-tide-link';
import { skyFor } from '@/lib/fishing/sky';
import { loadTides } from '@/lib/fishing/tides';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const station = stationFromParam((await params).id);
  return { title: station ? `Tide station: ${titleCaseName(station.officialName)}` : 'Tide station' };
}

export default async function TideStationPage({ params }: { params: Promise<{ id: string }> }) {
  const station = stationFromParam(decodeURIComponent((await params).id));
  if (!station) notFound();
  const name = titleCaseName(station.officialName);
  const kind = instrumentKind(station.live);
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  const begin = easternDate(now);
  const end = addCalendarDays(begin, 3);

  const [tideResult, waterResult, windResult, marineResult, harborMetResult, harborWlResult] = await Promise.allSettled([
    loadTides(station.id, begin, end),
    loadWater(station.lat, station.lon, station.id),
    loadWind(station.lat, station.lon, station.id),
    loadMarine(station.lat, station.lon),
    loadHarborMet(station.lat, station.lon),
    loadHarborWaterLevel(station.lat, station.lon),
  ]);
  const settled = <T,>(result: PromiseSettledResult<T>, what: string): T | null => {
    if (result.status === 'fulfilled') return result.value;
    console.error(`${what} did not load`, station.id);
    return null;
  };
  const nearbySpots = shoreSpotsNear(station.lat, station.lon);

  return (
    <PageWrapper leaf={name}>
      <HubPage
        title={`Tide station: ${name}`}
        eyebrow="Saltwater"
        subtitle={`${instrumentSubtitle(kind)} · NOAA ${station.id}${station.state ? ` · ${station.state}` : ''}`}
        width="5xl"
      >
        <Card title="What this station is">
          <p className="text-sm">{instrumentStatement(station.live)}</p>
          <p className="mt-3 text-sm">
            <a href={coopsStationHref(station.id)} target="_blank" rel="noopener noreferrer" className="font-bold underline">
              NOAA station page ({station.id})
            </a>
          </p>
        </Card>

        <SaltwaterConditions
          subject="station"
          tideStation={station}
          tideMiles={null}
          tides={settled(tideResult, 'Tide predictions')}
          water={readingWithinCutoff(settled(waterResult, 'Water temperature'))}
          wind={readingWithinCutoff(settled(windResult, 'Wind'))}
          marine={settled(marineResult, 'Marine forecast')}
          sky={skyFor(station.lat, station.lon, now)}
          now={now}
          harborMet={settled(harborMetResult, 'Harbor met')}
          harborWaterLevel={settled(harborWlResult, 'Harbor water level')}
        />

        <Card title="Fishing spots nearby">
          {nearbySpots.length > 0 ? (
            <ul className="space-y-1 text-sm">
              {nearbySpots.map((spot) => (
                <li key={spot.slug}>
                  <Link href={`/fishing/saltwater/${spot.slug}`} className="font-bold underline">
                    {spot.name}
                  </Link>
                  <span className="text-ink-2"> · {spot.access}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-2">— No mapped spots near this station.</p>
          )}
          <p className="mt-3 text-sm">
            <Link href="/fishing/saltwater" className="underline">All saltwater fishing spots</Link>
          </p>
        </Card>
      </HubPage>
    </PageWrapper>
  );
}
