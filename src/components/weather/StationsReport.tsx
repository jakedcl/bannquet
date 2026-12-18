import Link from 'next/link';
import { ExtremesReport } from '@/components/weather/ExtremesReport';
import { StationsTable } from '@/components/weather/StationsTable';
import { EXTRA_COLUMNS } from '@/lib/mountain-weather/station-columns';
import { stationLocation } from '@/lib/mountain-weather/station-locations';
import { siteCamerasByStation } from '@/lib/mountain-weather/webcams.server';
import { Card } from '@/components/hub/Card';
import { Notice } from '@/components/hub/Notice';
import type { ExtremeReport } from '@/lib/weather-extremes';
import { stationIdForName } from '@/lib/mountain-weather/station-directory';
import { groupNotReporting } from '@/lib/mountain-weather/not-reporting';
import { stationPagePath } from '@/lib/mountain-weather/station-links';
import { MWO_MESONET_PAGE } from '@/lib/mountain-weather/readers/mesonet-mwo';
import { NYS_MESONET_PAGE } from '@/lib/mountain-weather/readers/nys-mesonet';

/** Where each shown station is, from the station-locations files (each as its operator publishes it). */
async function stationSpots(stations: ExtremeReport['stations']): Promise<Record<string, { lat: number; lng: number }>> {
  const out: Record<string, { lat: number; lng: number }> = {};
  for (const station of stations) {
    const spot = await stationLocation(station.stationId);
    if (spot) out[station.stationId] = { lat: spot.lat, lng: spot.lon };
  }
  return out;
}

function upperFirst(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

type NotReportingStation = { name: string; stationId?: string; reason: string };
type NotReportingGroup = { reason: string; stations: Array<NotReportingStation & { pageId: string | null }> };

async function resolveNotReportingGroups(report: ExtremeReport): Promise<NotReportingGroup[]> {
  const missing = report.missing ?? [];
  const raw = groupNotReporting(report.notReporting ?? missing.map((name) => ({ name, reason: '' })));
  return Promise.all(
    raw.map(async (group) => ({
      reason: group.reason,
      stations: await Promise.all(
        group.stations.map(async (station) => ({
          ...station,
          pageId: station.stationId ?? (await stationIdForName(station.name)),
        })),
      ),
    })),
  );
}

export async function StationsReport({ report, initialKind }: { report: ExtremeReport; initialKind?: string }) {
  const spots = await stationSpots(report.stations);
  const notReportingGroups = await resolveNotReportingGroups(report);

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
  const savedCount = report.stations.filter((station) => station.fromStore).length;

  return (
    <div className="space-y-5">
      <ExtremesReport report={report} compact />

      <p className="text-sm text-ink-2">
        Measured by weather stations, not forecasts. Each reading is named for the place the station is in. Kind says
        where a station is: on a summit, on a mountainside below the top, at an airport, beside a state road (Road: a VTrans, NHDOT or MaineDOT road weather station), or in a town or valley (called
        &ldquo;Weather station&rdquo;). Greyed-out rows are stations whose last report is older than that source’s usual update interval.
        {savedCount > 0
          ? ' Rows marked "Last saved reading" are a station\'s last good reading, kept from an earlier refresh because the station or its source did not answer this time. They keep the station\'s own time and are never counted as current.'
          : ''}
      </p>

      {!hasMeasured ? (
        <Notice tone="warn">{report.error ?? 'The stations did not load. Try again in a minute.'}</Notice>
      ) : (
        <Card title={`All stations (${report.stations.length})`}>
          <p className="text-xs text-ink-2">
            Sorted by elevation. Click a station for everything its source reports; the Source column links to the source itself. Filter by kind, or by Where (land, water or both), to see just the
            summits, the mountainside stations, or the towns and valleys.
          </p>
          <StationsTable stations={report.stations} siteCameras={await siteCamerasByStation()} spots={spots} initialKind={initialKind} />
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
          {savedCount > 0 ? (
            <>
              {unavailable.join(' and ')} did not answer. Their stations show their last saved reading from the last 12 hours, greyed out
              and marked with its age; a station with no saved reading is not shown. Live readings come back on the next refresh.
            </>
          ) : (
            <>
              {unavailable.join(' and ')} did not answer, so its stations are not shown. They will come back on the next
              refresh.
            </>
          )}
        </Notice>
      ) : null}

      {hasNysMesonet ? (
        <p className="text-xs text-ink-2">
          Adirondack and Catskill stations from the{' '}
          <a href={NYS_MESONET_PAGE} className="font-bold underline" target="_blank" rel="noopener noreferrer">
            New York State Mesonet
          </a>
          .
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
              <Link href="/weather/stations?kind=cameras" className="font-bold underline">
                Cameras
              </Link>{' '}
              list, not Weather.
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
        <Notice title={`Not reporting right now (${missing.length} of ${report.attempted})`}>
          <div className="space-y-2">
            {notReportingGroups.map((group) => (
              <div key={group.reason || 'none'}>
                {group.reason ? <p className="text-caption font-bold text-ink">{upperFirst(group.reason)}</p> : null}
                <p>
                  {group.stations.map((station, index) => {
                    const id = station.pageId;
                    return (
                      <span key={station.stationId ?? station.name}>
                        {id ? (
                          <Link href={stationPagePath(id)} className="underline">
                            {station.name}
                          </Link>
                        ) : (
                          station.name
                        )}
                        {index < group.stations.length - 1 ? ', ' : ''}
                      </span>
                    );
                  })}
                </p>
              </div>
            ))}
          </div>
        </Notice>
      ) : null}
    </div>
  );
}