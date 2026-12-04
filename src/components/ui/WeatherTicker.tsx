'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { stationPagePath } from '@/lib/mountain-weather/station-links';
import { agoText } from '@/lib/age-text';
import { liveAgeMinutes, useNow } from '@/components/weather/LiveAge';

type WeatherStat = {
  label: string;
  value: string;
  location: string;
  stationId?: string;
  ageMinutes?: number | null;
  /** When the number shown was observed; the age is worked out from it here, since the response is cached for minutes. */
  observedAt?: string | null;
  valueMain?: string;
  valueNote?: string;
  stationName?: string;
  stationKind?: string;
  extras?: string[];
  sensorSnow?: { value: string; stationName: string; stationId: string; ageMinutes?: number | null; observedAt?: string | null };
  lowestWindChill?: { value: string; stationName: string; stationId: string; ageMinutes?: number | null; observedAt?: string | null };
};


const isObserver = (stat: WeatherStat) => stat.label.includes('OBSERVER');

/** Four cells: wind, high, low, and one snow report. The observer's report wins; the sensor reading rides along under it. */
function pickCells(stats: WeatherStat[]): WeatherStat[] {
  const observer = stats.find(isObserver);
  return stats.filter((s) => (s.label === 'DEEPEST SNOW' ? !observer : true)).sort((a, b) => order(a) - order(b));
}
function order(stat: WeatherStat): number {
  if (stat.label === 'HIGHEST WIND') return 0;
  if (stat.label === 'HIGHEST TEMP') return 1;
  if (stat.label === 'LOWEST TEMP') return 2;
  return 3;
}
function cellLabel(stat: WeatherStat): string {
  return isObserver(stat) ? 'Snow report' : stat.label === 'DEEPEST SNOW' ? 'Deepest snow' : stat.label.toLowerCase().replace(/^./, (c) => c.toUpperCase());
}

/** "41 mph" -> ["41", "mph"]; "50°F" -> ["50", "°F"]; "No snow" stays whole. */
function splitValue(main: string): [string, string] {
  const m = /^(-?[\d.,]+)\s*(.*)$/.exec(main);
  return m ? [m[1], m[2]] : [main, ''];
}

function StatCell({ stat, index, now }: { stat: WeatherStat; index: number; now: number | null }) {
  const statAge = liveAgeMinutes(stat.observedAt, stat.ageMinutes, now);
  const [num, unit] = splitValue(stat.valueMain ?? stat.value);
  const name = stat.stationName ?? stat.location;
  const meta = [isObserver(stat) ? 'Observer' : null, stat.stationName ? stat.stationKind : null, stat.stationId].filter(Boolean).join(' · ');
  const sensor = stat.sensorSnow;
  const chill = stat.lowestWindChill;
  const edge = index % 2 === 0 ? 'pr-3' : 'border-l border-on-dark/20 pl-3';
  const row = index >= 2 ? 'border-t border-on-dark/20' : '';
  const body = (
    <>
      <span className="flex items-baseline justify-between gap-2">
        <span className="caps min-w-0 text-tag text-on-dark/70">{cellLabel(stat)}</span>
        {statAge != null ? (
          <span className="shrink-0 whitespace-nowrap text-tag text-on-dark/70">{agoText(statAge)}</span>
        ) : null}
      </span>
      <span className="mt-2.5 flex flex-wrap items-baseline gap-1">
        <span className="text-display font-bold leading-none tabular-nums tracking-tight text-yellow">{num}</span>
        {unit ? <span className="text-meta font-bold text-on-dark">{unit}</span> : null}
        {stat.valueNote ? (
          <span className="ml-auto min-w-0 self-center whitespace-nowrap rounded-full bg-yellow px-1.5 py-0.5 text-tag font-bold text-brand-dark">
            {stat.valueNote.replace(/^gusts/, 'Gusts')}
          </span>
        ) : null}
      </span>
      <span className="mt-2.5 block text-meta font-bold leading-snug text-on-dark [overflow-wrap:anywhere]">{name}</span>
      {meta ? <span className="mt-0.5 block text-caption text-on-dark/70 [overflow-wrap:anywhere]">{meta}</span> : null}
      {stat.extras?.length || sensor || chill ? (
        <span className="mt-2 block space-y-0.5 border-t border-dashed border-on-dark/20 pt-1.5 text-caption text-on-dark/85">
          {stat.extras?.map((x) => <span key={x} className="block">{x}</span>)}
          {chill ? (
            <span className="block">
              Lowest wind chill: <b className="text-yellow">{chill.value}</b> at {chill.stationName} ({chill.stationId})
              {liveAgeMinutes(chill.observedAt, chill.ageMinutes, now) != null ? (
                <span className="whitespace-nowrap"> · {agoText(liveAgeMinutes(chill.observedAt, chill.ageMinutes, now)!)}</span>
              ) : null}
            </span>
          ) : null}
          {sensor ? (
            <span className="block">
              Deepest sensor: <b className="text-yellow">{sensor.value}</b> at {sensor.stationName}
              {liveAgeMinutes(sensor.observedAt, sensor.ageMinutes, now) != null ? (
                <span className="whitespace-nowrap"> · {agoText(liveAgeMinutes(sensor.observedAt, sensor.ageMinutes, now)!)}</span>
              ) : null}
            </span>
          ) : null}
        </span>
      ) : null}
    </>
  );
  const cellClass = `block h-full min-w-0 py-3.5 no-underline transition-colors hover:bg-on-dark/10 active:bg-on-dark/15 ${edge} ${row}`;
  return stat.stationId ? (
    <Link href={stationPagePath(stat.stationId)} className={cellClass}>
      {body}
    </Link>
  ) : (
    <div className={cellClass}>{body}</div>
  );
}

/** Live Northeast extremes for the Weather hub. Refreshes every 5 minutes. */
export default function WeatherTicker() {
  const [stats, setStats] = useState<WeatherStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const now = useNow();

  useEffect(() => {
    async function fetchStats() {
      try {
        const res = await fetch('/api/weather/extremes?headline=1');
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          const bodyText = await res.text();
          setError(bodyText?.slice(0, 80) || `Weather feed unavailable (${res.status})`);
          return;
        }
        const data = (await res.json()) as { success?: boolean; stats?: WeatherStat[]; error?: string } | null;
        if (data?.success && Array.isArray(data.stats)) {
          setStats(data.stats);
          setError(null);
        } else {
          setError(data?.error || `Weather feed unavailable (${res.status})`);
        }
      } catch (err) {
        console.error('Failed to fetch weather extremes:', err);
        setError('Weather feed unavailable');
      } finally {
        setLoading(false);
      }
    }

    fetchStats();
    const interval = setInterval(fetchStats, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <section aria-label="Live conditions" className="panel panel-green">
      <Link
        href="/weather/stations"
        className="transition-colors hover:bg-on-dark/10 active:bg-on-dark/15 flex min-h-11 items-center justify-between gap-3 px-3.5 pt-2.5 no-underline"
      >
        <span className="eyebrow flex items-center gap-2 text-yellow">
          <span className="animate-pulse motion-reduce:animate-none" aria-hidden="true">●</span>
          Weather stations
        </span>
        <span className="caps text-meta text-on-dark" aria-hidden="true">All ›</span>
      </Link>
      {loading ? (
        <p className="animate-pulse px-3.5 pb-3 pt-2 text-caption font-bold uppercase text-on-dark/80">Loading conditions…</p>
      ) : error || stats.length === 0 ? (
        <p className="px-3.5 pb-3 pt-2 text-caption font-bold text-on-dark/80">{error ?? 'No live readings yet.'}</p>
      ) : (
        <ul className="mx-3.5 grid min-w-0 grid-cols-2 border-t border-on-dark/20">
          {pickCells(stats).map((stat, i) => (
            <li key={`${stat.label}-${stat.location}`} className="min-w-0">
              <StatCell stat={stat} index={i} now={now} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
