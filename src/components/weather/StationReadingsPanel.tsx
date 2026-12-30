import type { StationField } from '@/lib/mountain-weather/station-fields/types';
import { STATION_READING_SECTIONS } from '@/lib/mountain-weather/station-page-groups';
import { formatStationFieldValue } from '@/lib/mountain-weather/station-page-headline';

function formatTime(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleString('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + ' ET';
}

function FieldRow({ field }: { field: StationField }) {
  return (
    <div className="flex items-baseline justify-between gap-x-3 gap-y-0.5 py-1.5 first:pt-0 last:pb-0">
      <dt className="min-w-24 text-meta text-ink-2">
        <span className={field.primary ? 'font-bold text-ink' : ''}>{field.label}</span>
        {field.sensor ? <span className="block text-caption text-ink-3">{field.sensor}</span> : null}
        {field.observedAt ? <span className="block text-caption text-ink-3">at {formatTime(field.observedAt)}</span> : null}
      </dt>
      <dd className="min-w-0 text-right [overflow-wrap:anywhere] text-meta tabular-nums text-ink">
        <span className={field.qc === 'failed' ? 'text-ink-3 line-through' : ''}>{formatStationFieldValue(field)}</span>
        {field.qc === 'failed' ? <span className="block text-caption text-ink-3">did not pass checks</span> : null}
      </dd>
    </div>
  );
}

/** All sensor readings in one dense grid (no per-group green title bars). */
export function StationReadingsPanel({ fields }: { fields: StationField[] }) {
  const sections = STATION_READING_SECTIONS.map((section) => ({
    ...section,
    fields: fields.filter((field) => section.groups.includes(field.group)),
  })).filter((section) => section.fields.length > 0);

  if (sections.length === 0) return null;

  return (
    <section className="panel">
      <div className="grid grid-cols-1 gap-px overflow-hidden bg-hairline sm:grid-cols-2">
        {sections.map((section) => (
          <div key={section.id} className="min-w-0 bg-surface p-3 sm:p-3.5 sm:last:odd:col-span-2">
            <h2 className="text-tag font-bold uppercase tracking-button text-ink-3">{section.title}</h2>
            <dl className="mt-2 divide-y divide-hairline">
              {section.fields.map((field, index) => (
                <FieldRow key={`${field.sourceKey}-${index}`} field={field} />
              ))}
            </dl>
          </div>
        ))}
      </div>
    </section>
  );
}