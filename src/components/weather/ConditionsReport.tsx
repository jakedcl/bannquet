import Link from 'next/link';
import { SummitStationsTable, TownStationsTable } from '@/components/weather/StationsTable';
import { Card } from '@/components/hub/Card';
import { Notice } from '@/components/hub/Notice';
import type { ExtremeReport } from '@/lib/weather-extremes';
import { formatObservationAge } from '@/lib/mountain-weather/format-display';
import { MWO_MESONET_PAGE } from '@/lib/mountain-weather/readers/mesonet-mwo';

export function ConditionsReport({
  report,
  showForecastLink = true,
}: {
  report: ExtremeReport;
  showForecastLink?: boolean;
}) {
  const summits = report.stations.filter((station) => station.tag === 'Summit');
  const mountainside = report.stations.filter((station) => station.tag === 'Mountainside');
  const towns = report.stations.filter((station) => station.tag !== 'Summit' && station.tag !== 'Mountainside');
  const unavailable = report.unavailable ?? [];
  const hasMesonet = report.stations.some((station) => station.source === 'MWO');
  const hasMeasured = report.stations.length > 0 && report.stats.length > 0;
  const missing = report.missing ?? [];

  return (
    <div className="space-y-5">
      <Card title="Live extremes right now">
        <p className="text-xs text-ink-2">
          Measured by weather stations, not forecasts. Each reading is named for the place the station is in. Summit
          stations are on a summit, mountainside stations are on a mountain below the top, and the rest are in towns
          and valleys. Greyed-out rows are stations whose last report is over two hours old; they are left out of the
          numbers above.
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
                <span className="text-ink-2"> @ {stat.location}</span>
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
        <Card title="Summit stations">
          {summits.length > 0 ? (
            <SummitStationsTable stations={summits} />
          ) : (
            <Notice>No summit station is reporting right now.</Notice>
          )}
        </Card>
      ) : null}

      {mountainside.length > 0 ? (
        <Card title="Mountainside stations">
          <p className="text-xs text-ink-2">On a mountain, below the summit. The elevation is listed for each.</p>
          <TownStationsTable stations={mountainside} />
        </Card>
      ) : null}

      {towns.length > 0 ? (
        <Card title="Towns and valley stations">
          <TownStationsTable stations={towns} />
        </Card>
      ) : null}

      {unavailable.length > 0 ? (
        <Notice>
          {unavailable.join(' and ')} did not answer, so its stations are not shown. They will come back on the next
          refresh.
        </Notice>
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
          Not reporting right now ({missing.length} of {report.attempted}): {missing.join(', ')}.
        </Notice>
      ) : null}
    </div>
  );
}