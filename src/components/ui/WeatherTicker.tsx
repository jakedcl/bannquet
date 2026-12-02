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
};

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
        <ul className="min-w-0 px-3.5 pb-3 pt-2">
          {stats.map((stat) => {
            const detail = [
              stat.location,
              stat.stationId ? stat.stationId : null,
              stat.ageMinutes != null ? `${stat.ageMinutes}m` : null,
            ].filter(Boolean).join(' · ');
            const body = (
              <>
                <span className="min-w-0 flex-1">
                  <span className="caps block text-caption text-on-dark/90">{stat.label}</span>
                  <span className="mt-0.5 line-clamp-2 text-caption text-on-dark/70 [overflow-wrap:anywhere]">
                    @ {detail}
                  </span>
                </span>
                <span className="shrink-0 pt-0.5 text-heading font-bold tabular-nums text-yellow">{stat.value}</span>
              </>
            );
            const rowClass = 'flex min-h-11 min-w-0 items-start justify-between gap-3 py-2.5';
            return (
              <li
                key={`${stat.label}-${stat.location}`}
                className="border-t border-on-dark/15 first:border-t-0"
              >
                {stat.stationId ? (
                  <Link href={stationPagePath(stat.stationId)} className={`${rowClass} transition-colors hover:bg-on-dark/10 active:bg-on-dark/15 no-underline`}>
                    {body}
                  </Link>
                ) : (
                  <div className={rowClass}>{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
