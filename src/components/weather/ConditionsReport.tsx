import Link from 'next/link';
import { StationsTable } from '@/components/weather/StationsTable';
import { Card } from '@/components/hub/Card';
import { Notice } from '@/components/hub/Notice';
import type { ExtremeReport } from '@/lib/weather-extremes';
import { stationIdForName } from '@/lib/mountain-weather/station-directory';
import { stationPagePath } from '@/lib/mountain-weather/station-links';
import { formatObservationAge } from '@/lib/mountain-weather/format-display';
import { MWO_MESONET_PAGE } from '@/lib/mountain-weather/readers/mesonet-mwo';
import { NYS_MESONET_PAGE } from '@/lib/mountain-weather/readers/nys-mesonet';

export function ConditionsReport({
  report,
  showForecastLink = true,
}: {
  report: ExtremeReport;
  showForecastLink?: boolean;
}) {
  const unavailable = report.unavailable ?? [];
  const hasMesonet = report.stations.some((station) => station.source === 'MWO');
  const hasNysMesonet = report.stations.some((station) => station.source === 'NYSM');
  const hasAsrc = report.stations.some((station) => station.source === 'ASRC');
  const hasSaddleback = report.stations.some((station) => station.source === 'WEATHERLINK');
  const hasMrg = report.stations.some((station) => station.source === 'AMBIENT');
  const hasResortPage = report.stations.some((station) => station.source === 'RESORT');
  const hasMeasured = report.stations.length > 0 && report.stats.length > 0;
  const missing = report.missing ?? [];

  return (
    <div className="space-y-5">
      <Card title="Live extremes right now">
        <p className="text-xs text-ink-2">
          Measured by weather stations, not forecasts. Each reading is named for the place the station is in. Type
          says where a station is: on a summit, on a mountainside below the top, at an airport, or in a town or valley
          (called &ldquo;Weather station&rdquo;). Greyed-out rows are stations whose last report is over two hours old; they are left out
          of the numbers above.
        </p>
        {!hasMeasured ? (
          <p className="text-sm font-bold">
            {report.error ?? 'The live conditions did not load.'}
          </p>
        ) : (
          <ul className="space-y-2 text-sm">
            {report.stats.map((stat) => (
              <li key={stat.label}>
                <span className="font-bold">{stat.label}:</span> {stat.value}
                <span className="text-ink-2">{stat.stationId ? ' @ ' : ' '}{stat.location}</span>
                {stat.stationId ? (
                  <span className="text-ink-2">
                    {' '}
                    · {stat.stationId}
                    {stat.ageMinutes != null ? ` · ${formatObservationAge(stat.ageMinutes)}` : ''}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        )}
        {showForecastLink ? (
          <p className="mt-4 text-sm">
            <Link href="/weather" className="font-bold underline">
              Mountain weather
            </Link>{' '}
            has full pages per place.
          </p>
        ) : null}
      </Card>

      {hasMeasured ? (
        <Card title={`All stations (${report.stations.length})`}>
          <p className="text-xs text-ink-2">
            Sorted by elevation. Click a station for everything its source reports; the Source column links to the source itself. Filter by type to see just the
            summits, the mountainside stations, or the towns and valleys.
          </p>
          <StationsTable stations={report.stations} />
        </Card>
      ) : null}

      {unavailable.length > 0 ? (
        <Notice>
          {unavailable.join(' and ')} did not answer, so its stations are not shown. They will come back on the next
          refresh.
        </Notice>
      ) : null}

      {hasNysMesonet ? (
        <p className="text-xs text-ink-2">
          Adirondack and Catskill stations from the{' '}
          <a href={NYS_MESONET_PAGE} className="font-bold underline" target="_blank" rel="noopener noreferrer">
            New York State Mesonet
          </a>
          , free for non-commercial use.
        </p>
      ) : null}

      {hasMrg || hasResortPage ? (
        <p className="text-xs text-ink-2">
          {hasMrg ? "Mad River Glen's stations are the resort's own public Ambient Weather stations. " : ''}
          {hasResortPage ? 'Killington temperatures are read from the resort\'s mountain report page and carry no time stamp, so they never count in the numbers above. Snow stake cameras have no readings.' : ''}
        </p>
      ) : null}

      {hasAsrc || hasSaddleback ? (
        <p className="text-xs text-ink-2">
          {hasAsrc ? 'Whiteface summit from the Atmospheric Sciences Research Center, University at Albany. ' : ''}
          {hasSaddleback ? "Saddleback's stations from the resort's public WeatherLink pages." : ''}
        </p>
      ) : null}

      {hasMesonet ? (
        <p className="text-xs text-ink-2">
          White Mountains stations from the{' '}
          <a href={MWO_MESONET_PAGE} className="font-bold underline" target="_blank" rel="noopener noreferrer">
            Mount Washington Observatory Regional Mesonet
          </a>
          . Other stations from the National Weather Service.
        </p>
      ) : null}

      {missing.length > 0 ? (
        <Notice>
          Not reporting right now ({missing.length} of {report.attempted}):{' '}
          {missing.map((name, index) => {
            const id = stationIdForName(name);
            return (
              <span key={name}>
                {id ? (
                  <Link href={stationPagePath(id)} className="underline">
                    {name}
                  </Link>
                ) : (
                  name
                )}
                {index < missing.length - 1 ? ', ' : '.'}
              </span>
            );
          })}
        </Notice>
      ) : null}
    </div>
  );
}