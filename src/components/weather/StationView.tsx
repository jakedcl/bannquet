import { Suspense } from 'react';
import { CameraThumbPlaceholder, CameraThumbStill } from '@/components/weather/CameraThumbStill';
import { Card } from '@/components/hub/Card';
import { Notice } from '@/components/hub/Notice';
import { StationTypeTag } from '@/components/mountain-weather/StationTypeTag';
import { Tag } from '@/components/hub/Button';
import { FIELD_GROUPS, type StationField } from '@/lib/mountain-weather/station-fields/types';
import { staleAfterMinutes } from '@/lib/mountain-weather/freshness-cutoffs';
import { elapsedText, stationSourceLink } from '@/lib/mountain-weather/station-links';
import { MapSpotLink } from '@/components/map/MapSpotLink';
import { spotMapFor } from '@/lib/maps/map-spot';
import { stationWhere } from '@/lib/mountain-weather/station-kinds';
import { stationLocation, stationWithoutLocationReason } from '@/lib/mountain-weather/station-locations';
import type { StationPageData } from '@/lib/mountain-weather/station-snapshot';
import type { MeasuredStation } from '@/lib/mountain-weather/measured-conditions';
import { formatColumnValue, EXTRA_COLUMNS } from '@/lib/mountain-weather/station-columns';
import { storedReadingLine } from '@/lib/mountain-weather/station-store-merge';
import { webcamKindLabel } from '@/lib/mountain-weather/webcam-display';
import { stationCameraGroups } from '@/lib/mountain-weather/webcams.server';
import { webcamPagePath, webcamStillImageUrls, type WebcamDef } from '@/lib/mountain-weather/webcams';

function CameraThumb({ webcam, imageUrl }: { webcam: WebcamDef; imageUrl: string | null }) {
  return (
    <li className="w-24 shrink-0">
      <a href={webcamPagePath(webcam.id)} className="block no-underline">
        {webcam.presentation === 'link' ? <CameraThumbPlaceholder linkOnly /> : imageUrl ? <CameraThumbStill src={imageUrl} alt={webcam.name} /> : <CameraThumbPlaceholder />}
        <span className="mt-1 block truncate text-caption text-ink-2">{webcam.name}</span>
      </a>
    </li>
  );
}

function CameraThumbRow({ webcams, stills }: { webcams: WebcamDef[]; stills?: ReadonlyMap<string, string> }) {
  return (
    <ul className="ui-scroll-x mb-3 flex flex-nowrap gap-2 overflow-x-auto overscroll-x-contain pb-1" aria-label="Camera previews">
      {webcams.map((webcam) => (
        <CameraThumb key={webcam.id} webcam={webcam} imageUrl={stills?.get(webcam.id) ?? null} />
      ))}
    </ul>
  );
}

async function StationCameraThumbs({ webcams }: { webcams: WebcamDef[] }) {
  const stills = await webcamStillImageUrls(webcams);
  return <CameraThumbRow webcams={webcams} stills={stills} />;
}

function formatValue(field: StationField): string {
  const value = typeof field.value === 'number' ? field.value.toLocaleString('en-US') : field.value;
  return field.unit ? `${value}${field.unit === '°F' || field.unit === '°' || field.unit === '%' ? '' : ' '}${field.unit}` : String(value);
}

const ASRC_NOTE =
  "UAlbany's Whiteface summit feed has been down since we first looked (November 30, 2026), and we do not know when or whether it will return. This page will fill in by itself if it does.";

function formatTime(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleString('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + ' ET';
}

/** JSON is shown indented; anything else (CSV) as it came. */
function readable(text: string): string {
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return text;
  }
}

/** The station's last saved reading: its own numbers and time, greyed and labelled so it never reads as live. */
function StoredReadingCard({ stored }: { stored: MeasuredStation }) {
  const rows: Array<{ label: string; value: string }> = [];
  if (stored.temperature != null) rows.push({ label: 'Air temperature', value: `${stored.temperature}°F` });
  if (stored.windSpeed != null) rows.push({ label: 'Wind', value: `${stored.windSpeed} mph` });
  if (stored.windGust != null) rows.push({ label: 'Gust', value: `${stored.windGust} mph` });
  if (stored.windChill != null) rows.push({ label: 'Feels like (reported by the station)', value: `${stored.windChill}°F` });
  if (stored.snowDepthIn != null) rows.push({ label: 'Snow on the ground', value: `${stored.snowDepthIn} in` });
  if (stored.road?.pavementTempF != null) rows.push({ label: 'Pavement', value: `${Math.round(stored.road.pavementTempF)}°F` });
  if (stored.road?.condition) rows.push({ label: 'Road surface', value: stored.road.condition });
  for (const column of EXTRA_COLUMNS) {
    const value = stored.columns?.[column.id];
    if (value != null) rows.push({ label: column.header, value: formatColumnValue(column.id, value) });
  }
  return (
    <Card title="Last saved reading">
      <p className="text-sm font-bold">
        {stored.ageMinutes != null ? storedReadingLine(elapsedText(stored.ageMinutes), stored.fromStoreReason) : 'Last saved reading'}
      </p>
      <p className="mt-1 text-xs text-ink-2">
        Taken by the station at {formatTime(stored.observedAt) ?? 'an unknown time'} and saved on an earlier refresh. It is not current.
      </p>
      {rows.length > 0 ? (
        <dl className="mt-3 divide-y divide-hairline text-sm text-ink-3">
          {rows.map((row) => (
            <div key={row.label} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2 first:pt-0 last:pb-0">
              <dt>{row.label}</dt>
              <dd className="text-right tabular-nums">{row.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </Card>
  );
}

/** Everything a source sends about one station, grouped, with the raw response underneath. */
export async function StationView({ data, notReportingReason = null, stored = null }: { data: StationPageData; notReportingReason?: string | null; stored?: MeasuredStation | null }) {
  const { entry, parsed, raw, error, ageMinutes: age } = data;
  const sourceUrl = entry.slug
    ? `https://ambientweather.net/devices/public/${entry.slug}`
    : entry.shareId
      ? `https://www.weatherlink.com/embeddablePage/show/${entry.shareId}/summary`
      : undefined;
  const cameraGroups = await stationCameraGroups(entry.id);
  const link = stationSourceLink({ source: entry.source, stationId: entry.id, sourceUrl, state: entry.state });
  const location = await stationLocation(entry.id);
  const noLocation = location ? null : await stationWithoutLocationReason(entry.id);
  // How old is too old depends on the source: freshness-cutoffs.ts (a mesonet report is old at 20 minutes, an observer's at 36 hours).
  const staleLimit = staleAfterMinutes(entry.source);
  const stale = age !== null && staleLimit !== null && age > staleLimit;

  return (
    <div className="space-y-5">
      <Card title="This station">
        <p className="flex flex-wrap items-center gap-2 text-sm">
          <StationTypeTag tag={entry.tag} />
          <span>{entry.state}</span>
          {entry.elevationFt !== null ? <span>· {entry.elevationFt.toLocaleString('en-US')} ft</span> : null}
          <span>· {entry.id}</span>
          {location ? (
            <MapSpotLink map={spotMapFor(stationWhere(entry))} lat={location.lat} lng={location.lon} label={entry.name} className="ml-1" />
          ) : null}
        </p>
        <p className="mt-2 text-sm">
          Source:{' '}
          <a href={link.href} target="_blank" rel="noopener noreferrer" className="font-bold underline">
            {link.full}
          </a>
          {parsed?.observedAt ? (
            <>
              {' '}
              · last report {formatTime(parsed.observedAt)}
              {age !== null ? ` (${elapsedText(age)} ago)` : ''}
            </>
          ) : null}
        </p>
        <p className="mt-2 text-sm">
          Location:{' '}
          {location ? (
            <>
              <span className="tabular-nums">
                {location.lat.toFixed(5)}, {location.lon.toFixed(5)}
              </span>{' '}
              <span className="text-ink-2">
                ({location.approximate ? 'approximate: ' : ''}
                {location.basis})
              </span>
            </>
          ) : (
            <span className="text-ink-2">none published. {noLocation}</span>
          )}
        </p>
        {notReportingReason ? <p className="mt-2 text-sm font-bold">Not in the live list: {notReportingReason}.</p> : null}
        {stale ? (
          <p className="mt-2 text-sm font-bold">This report is old. It is shown for reference and is not current.</p>
        ) : null}
      </Card>

      {entry.source === 'ASRC' && error ? <Notice>{ASRC_NOTE}</Notice> : null}

      {cameraGroups.map((group) => (
        <Card key={group.title} title={group.title}>
          <Suspense fallback={<CameraThumbRow webcams={group.webcams} />}>
            <StationCameraThumbs webcams={group.webcams} />
          </Suspense>
          <ul className="divide-y divide-hairline text-sm">
            {group.webcams.map((webcam) => (
              <li key={webcam.id} className="py-2 first:pt-0 last:pb-0">
                <p className="font-bold">
                  <a href={webcamPagePath(webcam.id)} className="underline">
                    {webcam.name}
                  </a>
                </p>
                <p className="text-caption text-ink-2">
                  {webcamKindLabel(webcam.kind)} · {webcam.operator}
                  {webcam.hostCredit ? ` · ${webcam.hostCredit}` : ''}
                </p>
                <p className="mt-1 text-caption text-ink-2">{webcam.about}</p>
              </li>
            ))}
          </ul>
        </Card>
      ))}

      {parsed && age === null && !error && entry.source === 'RESORT' ? (
        <Notice>The resort does not say when this temperature was taken, so it is shown without an age and never counts in the live extremes.</Notice>
      ) : null}

      {error && entry.source !== 'ASRC' ? (
        <Notice tone="warn">
          {entry.name} is not reporting right now: {error}
          {raw.length > 0 ? ' What the source did send is shown at the bottom.' : ''}
          {stored ? ' Its last saved reading is shown below.' : ''}
        </Notice>
      ) : null}

      {stored ? <StoredReadingCard stored={stored} /> : null}

      {parsed
        ? FIELD_GROUPS.map((group) => {
            const fields = parsed.fields.filter((field) => field.group === group.id);
            if (fields.length === 0) return null;
            return (
              <Card key={group.id} title={group.title}>
                <dl className="divide-y divide-hairline text-sm">
                  {fields.map((field, index) => (
                    <div key={`${field.sourceKey}-${index}`} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2 first:pt-0 last:pb-0">
                      <dt>
                        <span className={field.primary ? 'font-bold' : ''}>{field.label}</span>
                        {field.sensor ? <span className="block text-xs text-ink-2">{field.sensor}</span> : null}
                        {field.observedAt ? <span className="block text-xs text-ink-2">at {formatTime(field.observedAt)}</span> : null}
                      </dt>
                      <dd className="text-right tabular-nums">
                        <span className={field.qc === 'failed' ? 'text-ink-3 line-through' : ''}>{formatValue(field)}</span>
                        {field.qc === 'failed' ? <span className="block text-xs">failed the source&apos;s quality check</span> : null}
                      </dd>
                    </div>
                  ))}
                </dl>
              </Card>
            );
          })
        : null}

      {parsed && parsed.details.length > 0 ? (
        <Card title="About this station">
          <dl className="divide-y divide-hairline text-sm">
            {parsed.details.map((detail, index) => (
              <div key={`${detail.sourceKey}-${index}`} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2 first:pt-0 last:pb-0">
                <dt className="text-ink-2">{detail.label}</dt>
                <dd className="text-right [overflow-wrap:anywhere]">{detail.value}</dd>
              </div>
            ))}
          </dl>
        </Card>
      ) : null}

      {raw.length > 0 || (parsed && parsed.ignored.length > 0) ? (
        <Card title="Everything the source sent">
          <p className="text-xs text-ink-2">The unedited responses, so nothing the source offers is hidden.</p>
          <div className="mt-3 space-y-3">
            {raw.map((item) => (
              <details key={item.url} className="group">
                <summary className="btn btn-sm list-none [&::-webkit-details-marker]:hidden">{item.label}</summary>
                <p className="mt-2 text-xs text-ink-2 [overflow-wrap:anywhere]">{item.url}</p>
                <pre className="mt-2 max-h-96 overflow-auto whitespace-pre-wrap text-xs [overflow-wrap:anywhere]">{readable(item.text)}</pre>
              </details>
            ))}
            {parsed && parsed.ignored.length > 0 ? (
              <details className="group">
                <summary className="btn btn-sm list-none [&::-webkit-details-marker]:hidden">Left out</summary>
                <p className="mt-2 text-xs text-ink-2">
                  Left out on purpose:{' '}
                  {parsed.ignored.map((item) => `${item.sourceKey.replace(/^nws\./, 'NWS ')} (${item.reason})`).join('; ')}.
                </p>
              </details>
            ) : null}
          </div>
        </Card>
      ) : null}
    </div>
  );
}
