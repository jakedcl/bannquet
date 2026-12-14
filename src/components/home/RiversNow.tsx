import Image from 'next/image';
import Link from 'next/link';
import { Suspense } from 'react';
import { DASH_CELL, DashCellTop, DashExtras, DashGrid, DashName, DashNumber, DashPanel, dashCellEdge } from '@/components/home/DashPanel';
import { agoText, minutesSince } from '@/lib/age-text';
import { addCalendarDays, easternDate, formatEasternTime } from '@/lib/fishing/clock';
import { groupedFlow, pickHomeGauges, type HomeGauge } from '@/lib/fishing/home-gauges';
import { DEFAULT_TIDE_STATION, saltwaterConditionsHref } from '@/lib/fishing/tide-stations';
import { loadTides, nextExtreme } from '@/lib/fishing/tides';
import { loadMountainGauges } from '@/lib/fishing/usgs';

/**
 * Rivers fishing right now: one mountain river per region with its USGS flow, and the next NOAA tide.
 * Used by Home and the top of Fishing; `href` is where the panel header ("All ›") goes.
 */
export function RiversNowPanel({ href = '/fishing' }: { href?: string }) {
  return (
    <Suspense
      fallback={
        <DashPanel icon="fish" label="Fishing · rivers now" href={href} ariaLabel="Fishing">
          <p className="animate-pulse px-3.5 pb-3 pt-2 text-caption font-bold uppercase text-on-dark/80">Loading gauges…</p>
        </DashPanel>
      }
    >
      <FishingPanel href={href} />
    </Suspense>
  );
}

/** The map as a picture to tap: answers "where is it?" on Home. */
export function HomeMapTile() {
  return (
    <Link href="/map" className="panel relative block aspect-[5/2] overflow-hidden no-underline sm:aspect-[4/1]" aria-label="Open the map">
      <Image
        src="/home-map.jpg"
        alt="The Northeast on the Bannquet map"
        fill
        unoptimized
        sizes="(max-width: 768px) 100vw, 768px"
        className="object-cover"
      />
      <span className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-banner px-3.5 py-2">
        <span className="eyebrow text-yellow">Map</span>
        <span className="caps text-meta text-on-dark">Open the map ›</span>
      </span>
    </Link>
  );
}

function GaugeCell({ gauge, index, now }: { gauge: HomeGauge; index: number; now: number }) {
  const age = minutesSince(gauge.at, now);
  const extras = [
    gauge.temp ? `Water ${gauge.temp}` : null,
    gauge.height ? `Gage height ${gauge.height}` : null,
  ].filter((line): line is string => Boolean(line));
  return (
    <Link href={`/fishing/${gauge.site}`} className={`${DASH_CELL} ${dashCellEdge(index)}`}>
      <DashCellTop label={gauge.region} note={age == null ? null : agoText(age)} />
      <DashNumber num={groupedFlow(gauge.flow)} unit="cfs" />
      <DashName name={gauge.name} meta={`River gauge · USGS ${gauge.site}`} />
      <DashExtras lines={extras} />
    </Link>
  );
}

/** One mountain river per region with its current flow (USGS), and the next predicted tide (NOAA). */
async function FishingPanel({ href }: { href: string }) {
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  const station = DEFAULT_TIDE_STATION;
  const begin = easternDate(now);

  const [tideResult, gaugeResult] = await Promise.allSettled([
    loadTides(station.id, begin, addCalendarDays(begin, 1)),
    loadMountainGauges(),
  ]);
  const next = tideResult.status === 'fulfilled' ? nextExtreme(tideResult.value.extremes, now) : null;
  const gauges = gaugeResult.status === 'fulfilled' ? pickHomeGauges(gaugeResult.value) : [];

  return (
    <DashPanel icon="fish" label="Fishing · rivers now" href={href} ariaLabel="Fishing">
      {gauges.length === 0 ? (
        <p className="mx-3.5 border-t border-on-dark/20 py-3 text-caption font-bold text-on-dark/80">
          {gaugeResult.status === 'rejected' ? 'USGS river gauges did not answer.' : 'No current river readings.'}
        </p>
      ) : (
        <DashGrid>
          {gauges.map((gauge, i) => (
            <li key={gauge.site} className="min-w-0">
              <GaugeCell gauge={gauge} index={i} now={now} />
            </li>
          ))}
        </DashGrid>
      )}
      <Link
        href={saltwaterConditionsHref(station)}
        className="mx-3.5 flex min-h-11 flex-wrap items-baseline gap-x-3 gap-y-0.5 border-t border-on-dark/20 py-3 no-underline transition-colors hover:bg-on-dark/10 active:bg-on-dark/15"
      >
        <span className="caps text-tag text-on-dark/70">Next tide</span>
        {next ? (
          <span className="text-heading font-bold tabular-nums text-yellow">
            {next.kind === 'H' ? 'High' : 'Low'} {next.feet.toFixed(1)} <span className="text-meta text-on-dark">ft</span> · {formatEasternTime(next.time)}
          </span>
        ) : (
          <span className="text-meta font-bold text-on-dark/80">Not available</span>
        )}
        <span className="min-w-0 text-caption text-on-dark/70 [overflow-wrap:anywhere]">
          {station.officialName} · NOAA prediction
        </span>
      </Link>
    </DashPanel>
  );
}
