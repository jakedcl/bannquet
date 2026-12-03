'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { stationPagePath } from '@/lib/mountain-weather/station-links';

type WeatherStat = {
  label: string;
  value: string;
  location: string;
  stationId?: string;
  ageMinutes?: number | null;
  valueMain?: string;
  valueNote?: string;
  stationName?: string;
  stationKind?: string;
};

/** "5 min ago", "17 h ago", "2 d ago": short enough to always fit beside the label. */
function agoText(minutes: number): string {
  if (minutes < 60) return `${Math.max(0, Math.round(minutes))} min ago`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} h ago`;
  return `${Math.floor(minutes / 1440)} d ago`;
}

function StatCard({ stat }: { stat: WeatherStat }) {
  const main = stat.valueMain ?? stat.value;
  const name = stat.stationName ?? stat.location;
  const meta = [stat.stationName ? stat.stationKind : null, stat.stationId].filter(Boolean).join(' · ');
  const body = (
    <>
      <span className="flex items-start justify-between gap-2">
        <span className="caps min-w-0 flex-1 text-tag text-on-dark/80">{stat.label}</span>
        {stat.ageMinutes != null ? (
          <span className="shrink-0 whitespace-nowrap rounded-tag bg-on-dark/15 px-2 py-0.5 text-tag font-bold text-on-dark">
            {agoText(stat.ageMinutes)}
          </span>
        ) : null}
      </span>
      <span className="mt-2 flex items-end justify-between gap-3">
        <span className="min-w-0 flex-1">
          <span className="block text-meta font-bold text-on-dark [overflow-wrap:anywhere]">{name}</span>
          {meta ? <span className="mt-0.5 block text-caption text-on-dark/70 [overflow-wrap:anywhere]">{meta}</span> : null}
        </span>
        <span className="shrink-0 text-right">
          <span className="block text-title font-bold leading-none tabular-nums text-yellow">{main}</span>
          {stat.valueNote ? (
            <span className="mt-1 block text-caption font-bold text-on-dark/80">{stat.valueNote}</span>
          ) : null}
        </span>
      </span>
    </>
  );
  const cardClass = 'squircle block h-full rounded-control border border-on-dark/20 bg-on-dark/10 px-3 py-2.5';
  return stat.stationId ? (
    <Link href={stationPagePath(stat.stationId)} className={`${cardClass} transition-colors hover:bg-on-dark/15 active:bg-on-dark/20 no-underline`}>
      {body}
    </Link>
  ) : (
    <div className={cardClass}>{body}</div>
  );
}

/** Live Northeast extremes for the Weather hub. Refreshes every 5 minutes. */
export default function WeatherTicker() {
  const [stats, setStats] = useState<WeatherStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
          Live across the Northeast
        </span>
        <span className="caps text-meta text-on-dark" aria-hidden="true">All ›</span>
      </Link>
      {loading ? (
        <p className="animate-pulse px-3.5 pb-3 pt-2 text-caption font-bold uppercase text-on-dark/80">Loading conditions…</p>
      ) : error || stats.length === 0 ? (
        <p className="px-3.5 pb-3 pt-2 text-caption font-bold text-on-dark/80">{error ?? 'No live readings yet.'}</p>
      ) : (
        <ul className="grid min-w-0 gap-2 px-3 pb-3 pt-1 sm:grid-cols-2">
          {stats.map((stat) => (
            <li key={`${stat.label}-${stat.location}`} className="min-w-0 sm:last:odd:col-span-2">
              <StatCard stat={stat} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
