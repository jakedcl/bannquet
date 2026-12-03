import Link from 'next/link';
import { Card } from '@/components/hub/Card';
import { buttonClass } from '@/components/hub/Button';
import type { ExtremeReport } from '@/lib/weather-extremes';
import { LiveAge } from '@/components/weather/LiveAge';
import { stationPagePath } from '@/lib/mountain-weather/station-links';

/** The headline numbers across every live station, each naming and linking to the station that holds it. */
export function ExtremesReport({ report, compact = false }: { report: ExtremeReport; compact?: boolean }) {
  const hasMeasured = report.stations.length > 0 && report.stats.length > 0;
  const missing = report.missing ?? [];

  return (
    <Card title="Live extremes right now">
      <p className="text-xs text-ink-2">
        Measured by weather stations, not forecasts. Each reading is named for the place the station is in, and
        readings too old to be current are left out (each source has its own limit: 20 minutes for the mesonets, 90
        for NWS stations).
      </p>
      {!hasMeasured ? (
        <p className="text-sm font-bold">{report.error ?? 'The live extremes did not load.'}</p>
      ) : (
        <ul className={compact ? 'mt-2 grid gap-2 sm:grid-cols-2' : 'mt-2 space-y-3 text-sm'}>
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
      <p className="mt-3 text-sm">
        {hasMeasured ? (
          <>
            {report.attempted} stations.{' '}
            {missing.length === 0 ? 'All are answering right now.' : `${missing.length} not reporting right now.`}
          </>
        ) : null}
      </p>
      {!compact ? (
        <p className="mt-3">
          <Link href="/weather/stations" className={buttonClass('green', 'md')}>
            See all stations
          </Link>
        </p>
      ) : null}
    </Card>
  );
}