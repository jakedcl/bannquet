import Link from 'next/link';
import { Card } from '@/components/hub/Card';
import { buttonClass } from '@/components/hub/Button';
import type { ExtremeReport } from '@/lib/weather-extremes';
import { formatObservationAge } from '@/lib/mountain-weather/format-display';
import { stationPagePath } from '@/lib/mountain-weather/station-links';

/** The headline numbers across every live station, each naming and linking to the station that holds it. */
export function ExtremesReport({ report }: { report: ExtremeReport }) {
  const hasMeasured = report.stations.length > 0 && report.stats.length > 0;
  const missing = report.missing ?? [];
  // Cameras have a row and a page but no readings, so they are neither reporting nor missing.
  const cameras = report.stations.filter((station) => station.tag === 'Camera').length;
  const reporting = report.stations.length - cameras;
  const total = report.attempted - cameras;

  return (
    <div className="space-y-5">
      <Card title="Live extremes right now">
        <p className="text-xs text-ink-2">
          Measured by weather stations, not forecasts. Each reading is named for the place the station is in, and
          readings over two hours old are left out.
        </p>
        {!hasMeasured ? (
          <p className="text-sm font-bold">{report.error ?? 'The live extremes did not load.'}</p>
        ) : (
          <ul className="space-y-3 text-sm">
            {report.stats.map((stat) => (
              <li key={stat.label}>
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
                      {stat.ageMinutes != null ? ` · ${formatObservationAge(stat.ageMinutes)}` : ''}
                    </>
                  ) : (
                    stat.location
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 text-sm">
          {hasMeasured ? (
            <>
              {reporting} of {total} stations are reporting right now
              {missing.length > 0 ? `; ${missing.length} are not.` : '.'}
            </>
          ) : null}
        </p>
        <p className="mt-3">
          <Link href="/weather/stations" className={buttonClass('green', 'md')}>
            See all stations
          </Link>
        </p>
      </Card>
    </div>
  );
}
