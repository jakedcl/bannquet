import Link from 'next/link';
import { SummitStationsTable, TownStationsTable } from '@/components/weather/StationsTable';
import { WeatherGlanceList } from '@/components/weather/WeatherGlanceList';
import { Card } from '@/components/hub/Card';
import { Notice } from '@/components/hub/Notice';
import type { ExtremeReport } from '@/lib/weather-extremes';
import type { HubGlance } from '@/lib/mountain-weather/hub-glance';
import { formatObservationAge } from '@/lib/mountain-weather/format-display';

export function ConditionsReport({
  report,
  glances = [],
  showForecastLink = true,
}: {
  report: ExtremeReport;
  glances?: HubGlance[];
  showForecastLink?: boolean;
}) {
  const summits = report.stations.filter((station) => station.tag === 'Summit');
  const towns = report.stations.filter((station) => station.tag !== 'Summit');
  const hasMeasured = report.stations.length > 0 && report.stats.length > 0;
  const missing = report.missing ?? [];

  return (
    <div className="space-y-5">
      {report.partial ? (
        <p className="text-sm text-ink">
          No weather station answered ({report.failed} of {report.attempted}). The forecast lines below are still from
          the National Weather Service grid.
        </p>
      ) : null}
      <Card title="Live extremes right now">
        <p className="text-xs text-ink-2">
          Measured by weather stations, not forecasts. Each reading is named for the place the station is in. Only the
          summit stations are on a mountain; the rest are in towns and valleys.
        </p>
        {!hasMeasured ? (
          <p className="text-sm font-bold">
            {report.error ?? 'The live conditions did not load.'}
            {(report.glances?.length ?? 0) > 0 ? ' See place forecast lines below.' : ''}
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
            <Link href="/mountain-weather" className="font-bold underline">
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

      {towns.length > 0 ? (
        <Card title="Towns and valley stations">
          <TownStationsTable stations={towns} />
        </Card>
      ) : null}

      {missing.length > 0 ? (
        <Notice>
          Not reporting right now ({missing.length} of {report.attempted}): {missing.join(', ')}.
        </Notice>
      ) : null}

      {glances.length ? (
        <Card title="Forecast for each place" padded={false}>
          <p className="border-b border-hairline px-3 py-2 text-xs text-ink-2">
            The same NWS forecast each place page shows.
          </p>
          <WeatherGlanceList items={glances} />
        </Card>
      ) : null}
    </div>
  );
}