import Link from 'next/link';
import { SaltwaterBoard } from '@/components/fishing/SaltwaterBoard';
import { SaltwaterConditions } from '@/components/fishing/SaltwaterConditions';
import { FishingRows } from '@/components/fishing/FishingRows';
import { Card } from '@/components/hub/Card';
import PageWrapper from '@/components/ui/PageWrapper';
import { ADVISORIES, ADVISORIES_CHECKED, ADVISORIES_SOURCE, waterBody } from '@/lib/fishing/advisories';
import { chipClass } from '@/components/hub/Button';
import { addCalendarDays, easternDate } from '@/lib/fishing/clock';
import { loadMarine, loadWater, loadWind, type MarineForecast, type WaterReading, type WindReading } from '@/lib/fishing/marine';
import { MARINE_REGS_CHECKED, MARINE_REGS_SOURCE, regulationsToday } from '@/lib/fishing/marine-regs';
import {
  isNyJurisdiction,
  jurisdictionForPlace,
  officialConsumptionLinks,
  officialSaltwaterRulesLinks,
} from '@/lib/fishing/saltwater-jurisdiction';
import { loadSaltwaterConsumptionAdvisories } from '@/lib/fishing/saltwater-places-load';
import {
  readSaltwaterState,
  SALTWATER_STATE_FILTERS,
  saltwaterHref,
} from '@/lib/fishing/saltwater-rows';
import { skyFor } from '@/lib/fishing/sky';
import { resolveSaltwaterPlace, stationQueryParam } from '@/lib/fishing/tide-stations';
import {
  statenIslandAreaStations,
  statenIslandCoastalTableHref,
  statenIslandShoreHref,
  statenIslandStationBoardHref,
  STATEN_ISLAND_SHORE_SPOTS,
} from '@/lib/fishing/staten-island-hub';
import { loadTides, type TideSet } from '@/lib/fishing/tides';
import { loadHarborMet, loadHarborWaterLevel } from '@/lib/fishing/coops-ny-harbor-measured';
import { HubPage } from '@/components/hub/Page';

export const metadata = { title: 'Saltwater fishing' };

export const dynamic = 'force-dynamic';

function pillClass(on: boolean): string {
  return chipClass(on);
}

function jurisdictionStateFilter(jurisdiction: ReturnType<typeof jurisdictionForPlace>, coast: string) {
  return jurisdiction === 'other' ? coast : jurisdiction;
}

export default async function SaltwaterPage({
  searchParams,
}: {
  searchParams: Promise<{ station?: string; state?: string }>;
}) {
  const query = await searchParams;
  const station = resolveSaltwaterPlace(query.station);
  const state = readSaltwaterState(query.state);
  const jurisdiction = jurisdictionForPlace(station);
  const stationParam = stationQueryParam(station);
  const nyCurated = isNyJurisdiction(jurisdiction);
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

  const tides: TideSet | null = tideResult.status === 'fulfilled' ? tideResult.value : null;
  if (tideResult.status === 'rejected') console.error('Tide predictions did not load', station.id);

  const water: WaterReading | null = waterResult.status === 'fulfilled' ? waterResult.value : null;
  if (waterResult.status === 'rejected') console.error('Water temperature did not load', station.id);

  const wind: WindReading | null = windResult.status === 'fulfilled' ? windResult.value : null;
  if (windResult.status === 'rejected') console.error('Wind did not load', station.id);

  const marine: MarineForecast | null = marineResult.status === 'fulfilled' ? marineResult.value : null;
  if (marineResult.status === 'rejected') console.error('Marine forecast did not load', station.id);

  const harborMet = harborMetResult.status === 'fulfilled' ? harborMetResult.value : null;
  if (harborMetResult.status === 'rejected') console.error('Harbor met did not load', station.id);

  const harborWaterLevel = harborWlResult.status === 'fulfilled' ? harborWlResult.value : null;
  if (harborWlResult.status === 'rejected') console.error('Harbor water level did not load', station.id);

  const gisState = jurisdictionStateFilter(jurisdiction, state);
  const advisoriesPayload = await loadSaltwaterConsumptionAdvisories(gisState).catch(() => null);
  const gisAdvisories = advisoriesPayload
    ? advisoriesPayload.rows.filter((row) => row.stateLabel.toLowerCase() === jurisdiction || jurisdiction === 'other')
    : [];

  const rulesLinks = officialSaltwaterRulesLinks(jurisdiction);
  const consumptionLinks = officialConsumptionLinks(jurisdiction);

  const inSeasonRows = nyCurated
    ? regulationsToday(now).map((row) => ({
        id: row.id,
        name: row.name,
        detail: row.status,
        extra: `${row.size} · ${row.bag}`,
      }))
    : [{
        id: 'in-season-unavailable',
        name: 'Curated in-season table',
        detail: 'Not on Bannquet for this state',
        extra: '—',
      }];

  const eatSafeNyRows = nyCurated
    ? ADVISORIES.map((row) => ({
        id: row.id,
        name: waterBody(row.waterId)?.name ?? row.waterId,
        detail: row.fish,
        extra: `${row.general} / ${row.sensitive}`,
      }))
    : [];

  const eatSafeGisRows = gisAdvisories.map((row) => ({
    id: row.id,
    name: row.name,
    detail: row.status ?? '—',
    extra: row.linkOnly ? 'Link only · see source' : 'GIS advisory',
    href: row.href ?? undefined,
  }));

  const eatSafeRows = [...eatSafeNyRows, ...eatSafeGisRows];

  return (
    <PageWrapper>
      <HubPage title="Saltwater" eyebrow="Fishing" width="6xl">
        <SaltwaterConditions
          station={station}
          tides={tides}
          water={water}
          wind={wind}
          marine={marine}
          sky={skyFor(station.lat, station.lon, now)}
          now={now}
          coastState={state}
          harborMet={harborMet}
          harborWaterLevel={harborWaterLevel}
        />

        <Card title="In season now">
          <div id="in-season">
            <FishingRows
              rows={inSeasonRows}
              headers={{ name: 'Species', detail: 'Status', extra: 'Size and bag' }}
              empty="No regulations listed."
            />
            {nyCurated ? (
              <p className="mt-3 text-sm text-ink-2">
                NY marine limits at this station (NY). Not legal advice.{' '}
                <a href={MARINE_REGS_SOURCE} target="_blank" rel="noopener noreferrer" className="underline">
                  Last checked {MARINE_REGS_CHECKED}
                </a>
              </p>
            ) : (
              <p className="mt-3 text-sm text-ink-2">
                Bannquet does not copy species seasons or bag limits for {station.state || 'this state'}. Use the official
                links below.
              </p>
            )}
            <ul className="mt-3 space-y-2 text-sm">
              {rulesLinks.map((link) => (
                <li key={link.href}>
                  <a href={link.href} target="_blank" rel="noopener noreferrer" className="font-bold underline">
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </Card>

        <Card title="Eat safe">
          <FishingRows
            rows={eatSafeRows}
            headers={{ name: 'Water / place', detail: 'Fish or advisory', extra: 'Guidance' }}
            empty={nyCurated ? 'No advisories listed.' : 'Curated eat-safe table not available here. Use official links below.'}
          />
          {nyCurated ? (
            <p className="mt-3 text-sm text-ink-2">
              NYS DOH advisories for New York City marine waters. Do not eat crab or lobster tomalley. GIS fish advisories
              from the fishing map are included when listed for NY.{' '}
              <a href={ADVISORIES_SOURCE} target="_blank" rel="noopener noreferrer" className="underline">
                Last checked {ADVISORIES_CHECKED}
              </a>
            </p>
          ) : (
            <p className="mt-3 text-sm text-ink-2">
              Rows from official GIS when the map has them; otherwise not available here. Do not treat link-only map pins as
              meal advice.
            </p>
          )}
          <ul className="mt-3 space-y-2 text-sm">
            {consumptionLinks.length === 0 ? (
              <li className="text-ink-2">No official consumption link on file for this state — check your state fish and wildlife site.</li>
            ) : null}
            {consumptionLinks.map((link) => (
              <li key={link.href}>
                <a href={link.href} target="_blank" rel="noopener noreferrer" className="font-bold underline">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Coastal places">
          <div className="mb-4 flex gap-2 max-md:flex-nowrap max-md:overflow-x-auto md:flex-wrap" role="group" aria-label="State">
            {SALTWATER_STATE_FILTERS.map((item) => (
              <Link
                key={item.code}
                href={saltwaterHref(item.code, stationParam)}
                aria-current={item.code === state ? 'page' : undefined}
                className={pillClass(item.code === state)}
              >
                {item.label}
              </Link>
            ))}
          </div>
          {advisoriesPayload?.problems.map((problem) => (
            <p key={problem} className="mb-3 text-sm font-bold">{problem}</p>
          ))}
          <SaltwaterBoard key={state} state={state} />
        </Card>

        <Card title="Staten Island">
          <p className="mb-3 text-sm text-ink-2">
            Shore-first home water: five NOAA tide stations (Great Kills default), thirteen public shore-access pages
            with maps and eat-safe advice, and the full Northeast catalog beyond that.
          </p>
          <p className="text-xs font-bold uppercase text-ink-2">Tide stations</p>
          <div
            className="mt-2 flex gap-2 max-md:flex-nowrap max-md:overflow-x-auto md:flex-wrap"
            role="group"
            aria-label="Staten Island tide stations"
          >
            {statenIslandAreaStations().map((place) => {
              const on = place.id === station.id;
              return (
                <Link
                  key={place.id}
                  href={statenIslandStationBoardHref(place)}
                  aria-current={on ? 'page' : undefined}
                  className={chipClass(on, 'min-h-10')}
                >
                  {place.label}
                </Link>
              );
            })}
          </div>
          <p className="mt-4 text-xs font-bold uppercase text-ink-2">Shore access</p>
          <div
            className="mt-2 flex gap-2 max-md:flex-nowrap max-md:overflow-x-auto md:flex-wrap"
            role="group"
            aria-label="Staten Island shore access"
          >
            {STATEN_ISLAND_SHORE_SPOTS.map((spot) => (
              <Link
                key={spot.slug}
                href={statenIslandShoreHref(spot.slug)}
                className={chipClass(false, 'min-h-10')}
              >
                {spot.name}
              </Link>
            ))}
          </div>
          <p className="mt-3 text-sm">
            <Link href={statenIslandCoastalTableHref()} className="font-bold underline">
              All NY coastal places in the saltwater table
            </Link>
          </p>
        </Card>
      </HubPage>
    </PageWrapper>
  );
}