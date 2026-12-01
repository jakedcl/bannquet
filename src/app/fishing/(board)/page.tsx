import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Card } from '@/components/hub/Card';
import { chipClass } from '@/components/hub/Button';
import { ListGroup, ListRow } from '@/components/hub/ListRow';
import { DashboardGrid } from '@/components/ui/DashboardGrid';
import { DashboardWindow } from '@/components/ui/DashboardWindow';
import PageWrapper from '@/components/ui/PageWrapper';
import {
  addCalendarDays,
  easternDate,
  formatEasternRange,
  formatEasternTime,
} from '@/lib/fishing/clock';
import {
  hubRiverRows,
  sensorReadingDetail,
  stockingHeadlines as pickStockingHeadlines,
  tideExtremesToday,
} from '@/lib/fishing/fishing-hub';
import {
  FRESHWATER_STATE_FILTERS,
  freshwaterHref,
} from '@/lib/fishing/freshwater-states';
import { loadWater, loadWind, type WaterReading, type WindReading } from '@/lib/fishing/marine';
import { easternMonthDay, loadDailyMedians } from '@/lib/fishing/daily-stats';
import {
  MARINE_REGS_CHECKED,
  MARINE_REGS_SOURCE,
  openSpecies,
} from '@/lib/fishing/marine-regs';
import { resolveSaltwaterPlace, saltwaterConditionsHref, stationQueryParam } from '@/lib/fishing/tide-stations';
import { loadTides, nextExtreme, type TideSet } from '@/lib/fishing/tides';
import { loadActualStocking } from '@/lib/fishing/stocking';
import {
  fishingHubHref,
  statenIslandAreaStations,
  statenIslandCoastalTableHref,
  statenIslandShoreHref,
  statenIslandStationBoardHref,
  STATEN_ISLAND_SHORE_SPOTS,
} from '@/lib/fishing/staten-island-hub';
import { skyFor } from '@/lib/fishing/sky';
import { TROUT_CHECKED, TROUT_SOURCE, troutStreamStatus } from '@/lib/fishing/trout';
import type { GaugeView } from '@/lib/fishing/readings';
import { loadMountainGauges } from '@/lib/fishing/usgs';
import { FishingMetric } from '@/components/fishing/FishingMetric';
import { FishingProvenance, FishingProvenanceFootnote } from '@/components/fishing/FishingProvenance';
import { HubPage } from '@/components/hub/Page';
import {
  coopsWaterProvenance,
  coopsWindProvenance,
  FLOW_VERDICT_NOTE,
  solunarProvenance,
  tidePredictionProvenance,
  usgsVerdictProvenance,
} from '@/lib/fishing/data-provenance';

export const metadata = { title: 'Fishing' };

export const dynamic = 'force-dynamic';

const UNAVAILABLE = 'Data unavailable';

function pillClass(on: boolean): string {
  return chipClass(on, 'min-h-10');
}

export default async function FishingPage({
  searchParams,
}: {
  searchParams: Promise<{ site?: string; station?: string }>;
}) {
  const query = await searchParams;
  const site = query.site;
  if (site && /^\d+$/.test(site)) redirect(`/fishing/${site}`);

  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  const station = resolveSaltwaterPlace(query.station);
  const saltwaterBoardHref = saltwaterConditionsHref(station);
  const begin = easternDate(now);
  const sky = skyFor(station.lat, station.lon, now);
  const trout = troutStreamStatus(begin);

  const [tideResult, waterResult, windResult, gaugeResult] = await Promise.allSettled([
    loadTides(station.id, begin, addCalendarDays(begin, 1)),
    loadWater(station.lat, station.lon),
    loadWind(station.lat, station.lon),
    loadMountainGauges(),
  ]);

  const tides: TideSet | null = tideResult.status === 'fulfilled' ? tideResult.value : null;
  if (tideResult.status === 'rejected') console.error('Fishing hub tides did not load');

  const water: WaterReading | null = waterResult.status === 'fulfilled' ? waterResult.value : null;
  if (waterResult.status === 'rejected') console.error('Fishing hub water temperature did not load');

  const wind: WindReading | null = windResult.status === 'fulfilled' ? windResult.value : null;
  if (windResult.status === 'rejected') console.error('Fishing hub wind did not load');

  let gauges: GaugeView[] = [];
  let gaugesUnavailable = gaugeResult.status !== 'fulfilled';
  if (gaugeResult.status === 'fulfilled') {
    gauges = gaugeResult.value;
  } else {
    console.error('Fishing hub gauges did not load');
  }

  let medians: Record<string, number> = {};
  if (!gaugesUnavailable && gauges.length > 0) {
    try {
      const { month, day } = easternMonthDay(now);
      medians = await loadDailyMedians(gauges.map((gauge) => gauge.site), month, day);
    } catch {
      console.error('Fishing hub medians did not load');
    }
  }

  let stockingNews: ReturnType<typeof pickStockingHeadlines> = [];
  let stockingYear: string | null = null;
  try {
    const nyStock = await loadActualStocking();
    stockingYear = nyStock.year;
    stockingNews = pickStockingHeadlines(nyStock.rows, 6);
  } catch {
    console.error('Fishing hub NY stocking did not load');
  }

  const next = tides ? nextExtreme(tides.extremes, now) : null;
  const todayTides = tides ? tideExtremesToday(tides.extremes, now) : [];
  const rivers = hubRiverRows(gauges, medians, 6);
  const inSeason = openSpecies(begin).filter((row) => row.id !== 'striped-bass-hudson' && row.id !== 'blackfish-sound');
  const statenStations = statenIslandAreaStations();
  const currentStationParam = stationQueryParam(station);

  return (
    <PageWrapper>
      <HubPage
        title="Fishing"
        subtitle="Tides, river flows, stocking, and public access across the Northeast. Shore, stream, and boat — start here, then dig into freshwater or saltwater."
        width="6xl"
      >
        <Card title="Where to go" padded={false}>
          <ListGroup bare>
            <ListRow
              href={saltwaterBoardHref}
              title="Saltwater"
              subtitle="Tide stations, water temperature, wind, marine forecast, coastal GIS places, and eat-safe advisories"
            />
            <ListRow
              href="/fishing/freshwater"
              title="Freshwater"
              subtitle="State dashboards for rivers, lakes, stocking, access, and USGS flows on the fishing map"
            />
            <ListRow
              href="/map?basemap=fishing"
              title="Fishing map"
              subtitle="Official access, trout waters, stocking pins, gauges, and coastal layers in one map"
            />
          </ListGroup>
        </Card>

        <Card title="Freshwater by state">
          <p className="mb-3 text-sm text-ink-2">Jump to a state table on the freshwater dashboard.</p>
          <div className="flex gap-2 max-md:flex-nowrap max-md:overflow-x-auto md:flex-wrap" role="group" aria-label="State">
            {FRESHWATER_STATE_FILTERS.map((item) => (
              <Link
                key={item.code}
                href={item.code === 'all' ? freshwaterHref('all', 'all') : freshwaterHref(item.code, 'all')}
                className={pillClass(false)}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </Card>

        <Card title={`Saltwater conditions · ${station.label}`}>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            <FishingMetric
              label="Next tide (prediction)"
              value={
                next
                  ? `${next.kind === 'H' ? 'High' : 'Low'} ${next.feet.toFixed(1)} ft`
                  : tides
                    ? 'No upcoming tide'
                    : UNAVAILABLE
              }
              detail={next ? formatEasternTime(next.time) : station.officialName}
              provenance={tides ? tidePredictionProvenance(station.id, station.officialName) : null}
            />
            <FishingMetric
              label="Water temp"
              value={water ? `${water.fahrenheit.toFixed(1)} °F` : UNAVAILABLE}
              detail={sensorReadingDetail(water)}
              provenance={water ? coopsWaterProvenance(water) : null}
            />
            <FishingMetric
              label="Wind"
              value={wind ? wind.text : UNAVAILABLE}
              detail={sensorReadingDetail(wind)}
              provenance={wind ? coopsWindProvenance(wind) : null}
            />
            <FishingMetric
              label="Sunrise / sunset"
              value={sky.sunrise && sky.sunset ? `${formatEasternTime(sky.sunrise)} – ${formatEasternTime(sky.sunset)}` : UNAVAILABLE}
              detail={sky.moonPhase}
              provenance={solunarProvenance()}
            />
          </div>
          {tides ? (
            <FishingProvenance provenance={tidePredictionProvenance(station.id, station.officialName)} className="mt-3" />
          ) : null}
          <div className="mt-4">
            <p className="text-xs font-bold uppercase">Tides today (predictions)</p>
            {todayTides.length === 0 ? (
              <p className="mt-1 text-sm">{tides ? 'No highs or lows listed for today.' : UNAVAILABLE}</p>
            ) : (
              <ul className="mt-1 space-y-1 text-sm">
                {todayTides.map((row) => (
                  <li key={row.id}>
                    <span className="font-bold">{row.label}</span> {row.time}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <p className="mt-3 text-sm">
            <Link href={saltwaterBoardHref} className="font-bold underline">
              Full saltwater dashboard
            </Link>
          </p>
        </Card>

        <Card title="Solunar, for fun">
          <FishingProvenance provenance={solunarProvenance()} className="mb-3" />
          {sky.periods.length === 0 ? (
            <p className="text-sm">No periods listed today.</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {sky.periods.map((period) => (
                <li key={`${period.label}-${period.start}`}>
                  <span className="font-bold">{period.label}</span> {formatEasternRange(period.start, period.end)}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-sm text-ink-2">Moon and sun math only — not a bite forecast.</p>
        </Card>

        <DashboardGrid>
          <DashboardWindow title="River flows" href="/fishing/freshwater?tab=rivers">
            <FishingProvenance provenance={usgsVerdictProvenance()} className="mb-2" />
            <p className="mb-2 text-caption text-ink-2">{FLOW_VERDICT_NOTE}</p>
            {gaugesUnavailable ? <p className="text-sm font-bold">{UNAVAILABLE}</p> : null}
            {!gaugesUnavailable && rivers.length === 0 ? <p className="text-sm">No current readings.</p> : null}
            <ul className="space-y-1">
              {rivers.map((gauge) => (
                <li key={gauge.site} className="truncate text-sm">
                  <Link href={`/fishing/${gauge.site}`} className="font-bold underline">
                    {gauge.name}
                  </Link>
                  {' '}
                  {gauge.detail}
                </li>
              ))}
            </ul>
          </DashboardWindow>
          <DashboardWindow title="Saltwater in season" href={`${saltwaterBoardHref}#in-season`}>
            {inSeason.length === 0 ? <p className="text-sm">Nothing open.</p> : null}
            <ul className="space-y-1">
              {inSeason.slice(0, 8).map((row) => (
                <li key={row.id} className="truncate text-sm">
                  {row.name}
                </li>
              ))}
            </ul>
          </DashboardWindow>
        </DashboardGrid>

        <Card title="Stocking news">
          {stockingNews.length === 0 ? (
            <p className="text-sm">{stockingYear ? 'No recent rows in the NY file.' : UNAVAILABLE}</p>
          ) : (
            <>
              <p className="mb-3 text-sm text-ink-2">
                Recent lines from NY actual stocking{stockingYear ? ` (${stockingYear})` : ''}. Month and year only — not a day.
              </p>
              <ul className="space-y-2 text-sm">
                {stockingNews.map((row) => (
                  <li key={row.id}>
                    <span className="font-bold">{row.waterbody}</span>
                    {row.species ? ` · ${row.species}` : ''}
                    {' '}
                    <span className="text-ink-2">{row.when}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          <p className="mt-3 text-sm">
            <Link href="/fishing/freshwater?tab=stocking" className="font-bold underline">
              All stocking tables and state links
            </Link>
          </p>
        </Card>

        <Card title="Rules and advisories">
          <p className="text-sm">
            <span className="font-bold">{trout.title}.</span> {trout.detail}{' '}
            <a href={TROUT_SOURCE} target="_blank" rel="noopener noreferrer" className="underline">
              NY trout — last checked {TROUT_CHECKED}
            </a>
          </p>
          <p className="mt-3 text-sm">
            <span className="font-bold">{inSeason.length} saltwater species</span> open in the NY Bight today.{' '}
            <a href={MARINE_REGS_SOURCE} target="_blank" rel="noopener noreferrer" className="underline">
              Marine limits — last checked {MARINE_REGS_CHECKED}
            </a>
          </p>
          <p className="mt-3 text-sm">
            <Link href={`${saltwaterBoardHref}#in-season`} className="font-bold underline">
              Full in-season table
            </Link>
            {' · '}
            <Link href={saltwaterBoardHref} className="font-bold underline">
              Eat-safe fish advisories
            </Link>
          </p>
        </Card>

        <Card title="Staten Island">
          <p className="mb-3 text-sm text-ink-2">
            Shore-first home water: five NOAA tide stations (Great Kills default), thirteen public shore-access pages with maps and eat-safe advice, and the full Northeast catalog beyond that. Great Kills and Sandy Hook are popular shortcuts on the saltwater board; the other three stations are in the search table only unless you use the links here.
          </p>
          <p className="text-xs font-bold uppercase text-ink-2">Tide stations</p>
          <div className="mt-2 flex gap-2 max-md:flex-nowrap max-md:overflow-x-auto md:flex-wrap" role="group" aria-label="Staten Island tide stations">
            {statenStations.map((place) => {
              const param = stationQueryParam(place);
              const on = param === currentStationParam;
              return (
                <Link key={place.id} href={fishingHubHref(place)} aria-current={on ? 'page' : undefined} className={pillClass(on)}>
                  {place.label}
                </Link>
              );
            })}
          </div>
          <p className="mt-3 text-sm">
            {statenStations.map((place, index) => (
              <span key={place.id}>
                {index > 0 ? ' · ' : null}
                <Link href={statenIslandStationBoardHref(place)} className="underline">
                  {place.label} on saltwater
                </Link>
              </span>
            ))}
          </p>
          <p className="mt-4 text-xs font-bold uppercase text-ink-2">Shore access</p>
          <div className="mt-2 flex gap-2 max-md:flex-nowrap max-md:overflow-x-auto md:flex-wrap" role="group" aria-label="Staten Island shore access">
            {STATEN_ISLAND_SHORE_SPOTS.map((spot) => (
              <Link key={spot.slug} href={statenIslandShoreHref(spot.slug)} className={pillClass(false)}>
                {spot.name}
              </Link>
            ))}
          </div>
          <p className="mt-3 text-sm">
            <Link href={statenIslandCoastalTableHref()} className="font-bold underline">
              All NY coastal places in the saltwater table
            </Link>
            {' · '}
            <Link href={saltwaterBoardHref} className="font-bold underline">
              Full saltwater dashboard
            </Link>
          </p>
        </Card>

        <FishingProvenanceFootnote>
          Numbers here mix measured sensors, official predictions, and calculated fields — see each card.
        </FishingProvenanceFootnote>
      </HubPage>
    </PageWrapper>
  );
}