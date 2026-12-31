import Link from 'next/link';
import type { ExtremeReport, ExtremeStat } from '@/lib/weather-extremes';
import { LiveAge } from '@/components/weather/LiveAge';
import { stationPagePath } from '@/lib/mountain-weather/station-links';
import { extremeTiles, type ExtremeTileKind } from '@/lib/weather-extreme-tiles';

const TILE: Record<ExtremeTileKind, { label: string; tone: string }> = {
  warmest: { label: 'Warmest', tone: 'bg-heat-warm' },
  coldest: { label: 'Coldest', tone: 'bg-heat-freeze' },
  windiest: { label: 'Windiest', tone: 'bg-gust-calm' },
  snow: { label: 'Deepest snow', tone: 'bg-snow-bar' },
};

function Tile({ kind, stat }: { kind: ExtremeTileKind; stat: ExtremeStat }) {
  const { label, tone } = TILE[kind];
  const className = `flex h-full min-w-0 flex-col rounded-panel p-3 text-ink no-underline ${tone}`;
  const body = (
    <>
      <span className="text-caption font-bold">{label}</span>
      <span className="text-stat font-bold tabular-nums">
        {stat.valueMain ?? stat.value}
        {stat.valueNote ? <span className="ml-1.5 text-caption font-normal">{stat.valueNote}</span> : null}
      </span>
      <span className="mt-1 text-meta font-bold leading-tight">{stat.stationName ?? stat.location}</span>
      {stat.stationId ? (
        <span className="text-caption">
          {/* What kind of spot it is, so a valley reading never passes for a mountain's. */}
          {stat.stationKind ? <span className="block">{stat.stationKind}</span> : null}
          <LiveAge observedAt={stat.observedAt} ageMinutes={stat.ageMinutes} />
        </span>
      ) : null}
    </>
  );
  return stat.stationId ? (
    <Link href={stationPagePath(stat.stationId)} className={`ui-press ${className}`}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}

/** The headline numbers across every live station: one colored tile each, linking to the station that holds it. */
export function ExtremesReport({ report }: { report: ExtremeReport }) {
  const tiles = extremeTiles(report.stats);
  if (tiles.length === 0) return null;
  return (
    <section aria-label="Live extremes right now">
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {tiles.map(({ kind, stat }) => (
          <li key={kind} className="min-w-0">
            <Tile kind={kind} stat={stat} />
          </li>
        ))}
      </ul>
    </section>
  );
}
