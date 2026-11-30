import { Card } from '@/components/hub/Card';
import { Notice } from '@/components/hub/Notice';
import { Tag } from '@/components/hub/Button';
import { FIELD_GROUPS, type StationField } from '@/lib/mountain-weather/station-fields/types';
import { elapsedText, stationSourceLink } from '@/lib/mountain-weather/station-links';
import type { StationPageData } from '@/lib/mountain-weather/station-snapshot';

const STALE_AFTER_MINUTES = 120;

function formatValue(field: StationField): string {
  const value = typeof field.value === 'number' ? field.value.toLocaleString('en-US') : field.value;
  return field.unit ? `${value}${field.unit === '°F' || field.unit === '°' || field.unit === '%' ? '' : ' '}${field.unit}` : String(value);
}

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

/** Everything a source sends about one station, grouped, with the raw response underneath. */
export function StationView({ data }: { data: StationPageData }) {
  const { entry, parsed, raw, error, ageMinutes: age } = data;
  const link = stationSourceLink({ source: entry.source, stationId: entry.id });
  const stale = age !== null && age > STALE_AFTER_MINUTES;

  return (
    <div className="space-y-5">
      <Card title="This station">
        <p className="flex flex-wrap items-center gap-2 text-sm">
          <Tag kind="outline">{entry.tag}</Tag>
          <span>{entry.state}</span>
          {entry.elevationFt !== null ? <span>· {entry.elevationFt.toLocaleString('en-US')} ft</span> : null}
          <span>· {entry.id}</span>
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
        {stale ? (
          <p className="mt-2 text-sm font-bold">This report is old. It is shown for reference and is not current.</p>
        ) : null}
      </Card>

      {error ? (
        <Notice tone="warn">
          {entry.name} is not reporting right now: {error}
          {raw.length > 0 ? ' What the source did send is shown at the bottom.' : ''}
        </Notice>
      ) : null}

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
                        {field.primary && field.qc !== 'failed' ? <span className="block text-xs text-ink-2">used on the Conditions page</span> : null}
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

      {parsed && parsed.ignored.length > 0 ? (
        <p className="text-xs text-ink-2">
          Left out on purpose:{' '}
          {parsed.ignored.map((item) => `${item.sourceKey} (${item.reason})`).join('; ')}.
        </p>
      ) : null}

      {raw.length > 0 ? (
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
          </div>
        </Card>
      ) : null}
    </div>
  );
}
