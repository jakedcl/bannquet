import Link from 'next/link';
import { Card } from '@/components/hub/Card';
import { buttonClass } from '@/components/hub/Button';
import type { ExtremeReport } from '@/lib/weather-extremes';
import { LiveAge } from '@/components/weather/LiveAge';
import { stationPagePath } from '@/lib/mountain-weather/station-links';
import { conditionsTabHref } from '@/lib/conditions/hub-paths';

/** The headline numbers across every live station, each naming and linking to the station that holds it. */
export function ExtremesReport({ report, compact = false }: { report: ExtremeReport; compact?: boolean }) {
  const hasMeasured = report.stations.length > 0 && report.stats.length > 0;
  const missing = report.missing ?? [];

  return (
    <Card title="Live extremes right now">
      <p className="text-xs text-ink-2">
        Live weather station readings — stale reports are excluded.
      </p>
      {!hasMeasured ? (
        <p className="text-sm font-bold">{report.error ?? 'The live extremes did not load.'}</p>
      ) : (
        <ul className={compact ? 'mt-2 grid gap-x-4 gap-y-2 sm:grid-cols-2' : 'mt-2 space-y-3 text-sm'}>
          {report.stats.map((stat) => (
            <li key={stat.label} className={compact ? 'min-w-0 text-sm' : undefined}>
              <span className="font-bold">{stat.label}:</span> {stat.value}
              <span className="block text-ink-2">
                {stat.stationId ? (
                  <>
                    @{' '}
                    <Link href={stationPagePath(stat.stationId)} className="underline">
                      {stat.location}
                    </Link>
                    {' · '}
                    {stat.stationId}
                    {stat.ageMinutes != null ? (
                      <>
                        {' · '}
                        <LiveAge observedAt={stat.observedAt} ageMinutes={stat.ageMinutes} />
                      </>
                    ) : null}
                  </>
                ) : (
                  stat.location
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-2 text-xs text-ink-2">
        {hasMeasured ? (
          <>
            {report.attempted} stations.{' '}
            {missing.length === 0 ? 'All are answering right now.' : `${missing.length} not reporting right now.`}
          </>
        ) : null}
      </p>
      {!compact ? (
        <p className="mt-3">
          <Link href={conditionsTabHref('stations')} className={buttonClass('green', 'md')}>
            See all stations
          </Link>
        </p>
      ) : null}
    </Card>
  );
}