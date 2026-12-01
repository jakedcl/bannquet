import Link from 'next/link';
import { StationsTable } from '@/components/weather/StationsTable';
import { EXTRA_COLUMNS } from '@/lib/mountain-weather/station-columns';
import { Card } from '@/components/hub/Card';
import { Notice } from '@/components/hub/Notice';
import type { ExtremeReport } from '@/lib/weather-extremes';
import { stationIdForName } from '@/lib/mountain-weather/station-directory';
import { stationPagePath } from '@/lib/mountain-weather/station-links';
import { MWO_MESONET_PAGE } from '@/lib/mountain-weather/readers/mesonet-mwo';
import { NYS_MESONET_PAGE } from '@/lib/mountain-weather/readers/nys-mesonet';

export function StationsReport({ report }: { report: ExtremeReport }) {
  const unavailable = report.unavailable ?? [];
  const hasMesonet = report.stations.some((station) => station.source === 'MWO');
  const hasNysMesonet = report.stations.some((station) => station.source === 'NYSM');
  const hasAsrc = report.stations.some((station) => station.source === 'ASRC');
  const hasSaddleback = report.stations.some((station) => station.source === 'WEATHERLINK');
  const hasMrg = report.stations.some((station) => station.source === 'AMBIENT');
  const hasResortPage = report.stations.some((station) => station.source === 'RESORT');
  const hasObservers = report.stations.some((station) => station.source === 'OBSERVER');
  const hasMeasured = report.stations.length > 0;
  const missing = report.missing ?? [];

  return (
    <div className="space-y-5">
      <p className="text-sm text-ink-2">
        Measured by weather stations, not forecasts. Each reading is named for the place the station is in. Type says
        where a station is: on a summit, on a mountainside below the top, at an airport, beside a state road (Road: a VTrans, NHDOT or MaineDOT road weather station), or in a town or valley (called
        &ldquo;Weather station&rdquo;). Greyed-out rows are stations whose last report is over two hours old. For the
        highest wind, the lowest temperature and the deepest snow, see{' '}
        <Link href="/weather/extremes" className="font-bold underline">
          Extremes
        </Link>
        .
      </p>

      {!hasMeasured ? (
        <Notice tone="warn">{report.error ?? 'The stations did not load. Try again in a minute.'}</Notice>
      ) : (
        <Card title={`All stations (${report.stations.length})`}>
          <p className="text-xs text-ink-2">
            Sorted by elevation. Click a station for everything its source reports; the Source column links to the source itself. Filter by type to see just the
            summits, the mountainside stations, or the towns and valleys.
          </p>
          <StationsTable stations={report.stations} />
        </Card>
      )}

      {hasMeasured ? (
        <details className="text-sm">
          <summary className="btn btn-sm list-none [&::-webkit-details-marker]:hidden">About these columns</summary>
          <div className="mt-3 space-y-2 text-xs text-ink-2">
            <p>
              Scroll the table sideways: the columns are in order of how many stations report them, so the ones near the
              left have a value for most stations and the ones on the right only for a few. A dash means that station
              does not send it. Nothing is calculated; the only changes are unit conversions. Hover a column name for what
              it means.
            </p>
            <ul className="list-disc space-y-1 pl-5">
              {EXTRA_COLUMNS.map((column) => (
                <li key={column.id}>
                  <strong>{column.header}:</strong> {column.note}
                </li>
              ))}
              <li>
                <strong>Feels like:</strong> only the number a station reports itself (its wind chill or heat index);
                never worked out here.
              </li>
            </ul>
          </div>
        </details>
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

      {hasObservers ? (
        <p className="text-xs text-ink-2">
          Observer stations are National Weather Service cooperative observers: volunteers and agencies who measure by
          hand and report once a day, mostly around 7 AM, read through the Iowa Environmental Mesonet. Some report only
          in winter, so a row can be blank until its observer reports, and it fills in then. They are never part of the
          live extremes.
        </p>
      ) : null}

      {hasMrg || hasResortPage ? (
        <p className="text-xs text-ink-2">
          {hasMrg ? "Mad River Glen's stations are the resort's own public Ambient Weather stations. " : ''}
          {hasResortPage ? (
            <>
              Killington temperatures are read from the resort&apos;s mountain report page and carry no time stamp, so they never count in the numbers above.{' '}
              Snow stake cameras are on the{' '}
              <Link href="/weather/webcams" className="font-bold underline">
                Webcams
              </Link>{' '}
              page, not Stations.
            </>
          ) : (
            ''
          )}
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
