import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Card } from '@/components/hub/Card';
import { ListGroup, ListRow } from '@/components/hub/ListRow';
import { DashboardGrid } from '@/components/ui/DashboardGrid';
import { DashboardWindow } from '@/components/ui/DashboardWindow';
import PageWrapper from '@/components/ui/PageWrapper';
import { addCalendarDays, easternDate, formatEasternTime } from '@/lib/fishing/clock';
import { loadWater, loadWind, type WaterReading, type WindReading } from '@/lib/fishing/marine';
import { easternMonthDay, loadDailyMedians } from '@/lib/fishing/daily-stats';
import { withVerdicts } from '@/lib/fishing/flow-verdict';
import { openSpecies } from '@/lib/fishing/marine-regs';
import { plainWaterName, type GaugeView } from '@/lib/fishing/readings';
import { DEFAULT_TIDE_STATION } from '@/lib/fishing/tide-stations';
import { loadTides, nextExtreme, type TideSet } from '@/lib/fishing/tides';
import { loadMountainGauges } from '@/lib/fishing/usgs';
import { HubPage } from '@/components/hub/Page';

export const metadata = { title: 'Fishing' };

export const dynamic = 'force-dynamic';

const UNAVAILABLE = 'Data unavailable';

export default async function FishingPage({
  searchParams,
}: {
  searchParams: Promise<{ site?: string }>;
}) {
  const site = (await searchParams).site;
  if (site && /^\d+$/.test(site)) redirect(`/fishing/${site}`);

  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  const station = DEFAULT_TIDE_STATION;
  const begin = easternDate(now);

  let tides: TideSet | null = null;
  try {
    tides = await loadTides(station.id, begin, addCalendarDays(begin, 1));
  } catch {
    console.error('Dashboard tides did not load');
  }

  let water: WaterReading | null = null;
  try {
    water = await loadWater(station.lat, station.lon);
  } catch {
    console.error('Dashboard water temperature did not load');
  }

  let wind: WindReading | null = null;
  try {
    wind = await loadWind(station.lat, station.lon);
  } catch {
    console.error('Dashboard wind did not load');
  }

  let gauges: GaugeView[] = [];
  let gaugesUnavailable = false;
  try {
    gauges = await loadMountainGauges();
  } catch {
    console.error('Dashboard gauges did not load');
    gaugesUnavailable = true;
  }

  let medians: Record<string, number> = {};
  if (!gaugesUnavailable && gauges.length > 0) {
    try {
      const { month, day } = easternMonthDay(now);
      medians = await loadDailyMedians(gauges.map((gauge) => gauge.site), month, day);
    } catch {
      console.error('Dashboard medians did not load');
    }
  }

  const next = tides ? nextExtreme(tides.extremes, now) : null;
  const rivers = withVerdicts(gauges, medians).filter((gauge) => gauge.flowState === 'value' && gauge.flow).slice(0, 4);
  const inSeason = openSpecies(begin).filter((row) => row.id !== 'striped-bass-hudson' && row.id !== 'blackfish-sound');

  return (
    <PageWrapper>
      <HubPage title="Fishing" width="6xl">
        <p className="mb-4 text-sm">
          <Link href="/map?basemap=fishing" className="inline-flex min-h-10 items-center font-bold underline">
            Open fishing map
          </Link>
        </p>
        <DashboardGrid>
          <DashboardWindow title="Next tide" href="/fishing/saltwater">
            <p className="text-sm font-bold">{station.label}</p>
            <p className="mt-1 text-sm">
              {next ? `${next.kind === 'H' ? 'High' : 'Low'} ${next.feet.toFixed(1)} ft at ${formatEasternTime(next.time)}` : tides ? 'No upcoming tide' : UNAVAILABLE}
            </p>
          </DashboardWindow>
          <DashboardWindow title="Water" href="/fishing/saltwater">
            <p className="text-sm font-bold">{water ? `${water.fahrenheit.toFixed(1)} °F` : UNAVAILABLE}</p>
            <p className="mt-1 text-sm">{water ? water.stationName : station.label}</p>
          </DashboardWindow>
          <DashboardWindow title="Wind" href="/fishing/saltwater">
            <p className="text-sm font-bold">{wind ? wind.text : UNAVAILABLE}</p>
            <p className="mt-1 text-sm">{wind ? wind.stationName : station.label}</p>
          </DashboardWindow>
          <DashboardWindow title="In season" href="/fishing/saltwater#in-season">
            {inSeason.length === 0 ? <p className="text-sm">Nothing open.</p> : null}
            <ul className="space-y-1">
              {inSeason.slice(0, 6).map((row) => (
                <li key={row.id} className="truncate text-sm">{row.name}</li>
              ))}
            </ul>
          </DashboardWindow>
          <DashboardWindow title="Rivers" href="/fishing/freshwater">
            {gaugesUnavailable ? <p className="text-sm font-bold">{UNAVAILABLE}</p> : null}
            {!gaugesUnavailable && rivers.length === 0 ? <p className="text-sm">No current readings.</p> : null}
            <ul className="space-y-1">
              {rivers.map((gauge) => (
                <li key={gauge.site} className="truncate text-sm">
                  <Link href={`/fishing/${gauge.site}`} className="font-bold underline">{plainWaterName(gauge.name)}</Link>
                  {gauge.verdict ? ` ${gauge.verdict}` : ` ${gauge.flow} cfs`}
                </li>
              ))}
            </ul>
          </DashboardWindow>
        </DashboardGrid>
        <Card title="Fishing pages" padded={false}>
          <ListGroup bare>
            <ListRow href="/fishing/freshwater" title="Freshwater" subtitle="Streams and rivers, flows and the map" />
            <ListRow href="/fishing/saltwater" title="Saltwater" subtitle="Tides, water temperature, wind and shore spots" />
            <ListRow href="/fishing/stocking" title="Stocking" subtitle="Recently stocked waters, on the freshwater page" />
          </ListGroup>
        </Card>
      </HubPage>
    </PageWrapper>
  );
}
