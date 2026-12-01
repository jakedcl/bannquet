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
  assembleSaltwaterRows,
  readSaltwaterState,
  SALTWATER_STATE_FILTERS,
  saltwaterHref,
} from '@/lib/fishing/saltwater-rows';
import { loadSaltwaterGisFeatures } from '@/lib/fishing/saltwater-waters-gis';
import { skyFor } from '@/lib/fishing/sky';
import { tideStation } from '@/lib/fishing/tide-stations';
import { loadTides, type TideSet } from '@/lib/fishing/tides';
import { HubPage } from '@/components/hub/Page';

export const metadata = { title: 'Saltwater fishing' };

export const dynamic = 'force-dynamic';

function pillClass(on: boolean): string {
  return chipClass(on);
}

export default async function SaltwaterPage({
  searchParams,
}: {
  searchParams: Promise<{ station?: string; state?: string }>;
}) {
  const query = await searchParams;
  const station = tideStation(query.station);
  const state = readSaltwaterState(query.state);
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  const begin = easternDate(now);
  const end = addCalendarDays(begin, 3);

  let tides: TideSet | null = null;
  try {
    tides = await loadTides(station.id, begin, end);
  } catch {
    console.error('Tide predictions did not load', station.id);
  }

  let water: WaterReading | null = null;
  try {
    water = await loadWater(station.lat, station.lon);
  } catch {
    console.error('Water temperature did not load', station.id);
  }

  let wind: WindReading | null = null;
  try {
    wind = await loadWind(station.lat, station.lon);
  } catch {
    console.error('Wind did not load', station.id);
  }

  let marine: MarineForecast | null = null;
  try {
    marine = await loadMarine(station.lat, station.lon);
  } catch {
    console.error('Marine forecast did not load', station.id);
  }

  const gis = await loadSaltwaterGisFeatures();
  const { rows } = assembleSaltwaterRows(state, gis.features);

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
        />
        <Card title="In season now">
          <div id="in-season">
            <FishingRows
              rows={regulationsToday(now).map((row) => ({
                id: row.id,
                name: row.name,
                detail: row.status,
                extra: `${row.size} · ${row.bag}`,
              }))}
              headers={{ name: 'Species', detail: 'Status', extra: 'Size and bag' }}
              empty="No regulations listed."
            />
            <p className="mt-3 text-sm text-ink-2">
              NY Bight limits, including Staten Island.{' '}
              <a href={MARINE_REGS_SOURCE} target="_blank" rel="noopener noreferrer" className="underline">
                Last checked {MARINE_REGS_CHECKED}
              </a>
            </p>
          </div>
        </Card>
        <Card title="Eat safe">
          <FishingRows
            rows={ADVISORIES.map((row) => ({
              id: row.id,
              name: waterBody(row.waterId)?.name ?? row.waterId,
              detail: row.fish,
              extra: `${row.general} / ${row.sensitive}`,
            }))}
            headers={{ name: 'Water', detail: 'Fish', extra: 'General / sensitive' }}
            empty="No advisories listed."
          />
          <p className="mt-3 text-sm text-ink-2">
            Do not eat crab or lobster tomalley.{' '}
            <a href={ADVISORIES_SOURCE} target="_blank" rel="noopener noreferrer" className="underline">
              Last checked {ADVISORIES_CHECKED}
            </a>
          </p>
        </Card>
        <Card title="Coastal places">
          <div className="mb-4 flex gap-2 max-md:flex-nowrap max-md:overflow-x-auto md:flex-wrap" role="group" aria-label="State">
            {SALTWATER_STATE_FILTERS.map((item) => (
              <Link
                key={item.code}
                href={saltwaterHref(item.code, station.slug)}
                aria-current={item.code === state ? 'page' : undefined}
                className={pillClass(item.code === state)}
              >
                {item.label}
              </Link>
            ))}
          </div>
          {gis.problems.map((problem) => (
            <p key={problem} className="mb-3 text-sm font-bold">{problem}</p>
          ))}
          <SaltwaterBoard rows={rows} />
        </Card>
      </HubPage>
    </PageWrapper>
  );
}