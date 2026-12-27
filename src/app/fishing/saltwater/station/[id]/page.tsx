import { notFound } from 'next/navigation';
import { SaltwaterSpotPage } from '@/components/fishing/SaltwaterSpotPage';
import { coopsStationHref } from '@/lib/fishing/coops-tide-catalog';
import { instrumentKind, instrumentSubtitle } from '@/lib/fishing/saltwater-instruments';
import { stationQueryParam, titleCaseName } from '@/lib/fishing/saltwater-place';
import { stationFromParamCatalog } from '@/lib/fishing/saltwater-place.server';

export const dynamic = 'force-dynamic';
/** Sections stream in as sources answer; the project's 15 s default cut the page off mid-stream. */
export const maxDuration = 60;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const station = await stationFromParamCatalog((await params).id);
  return { title: station ? `Tide station: ${titleCaseName(station.officialName)}` : 'Tide station' };
}

export default async function TideStationPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const station = await stationFromParamCatalog(decodeURIComponent((await params).id));
  if (!station) notFound();
  const name = titleCaseName(station.officialName);
  const kind = instrumentKind(station.live);
  const path = `/fishing/saltwater/station/${stationQueryParam(station)}`;

  return (
    <SaltwaterSpotPage
      searchParams={await searchParams}
      tideStation={station}
      spot={{
        catalogPlaceId: `sw-${station.id}`,
        name,
        kindLabel: instrumentSubtitle(kind),
        stateLabel: station.state,
        lat: station.lat,
        lon: station.lon,
        detail: `NOAA tide station ${station.id}`,
        waterId: null,
        sourceName: `NOAA CO-OPS station ${station.id}`,
        sourceHref: coopsStationHref(station.id),
        path,
      }}
    />
  );
}