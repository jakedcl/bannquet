import type { ReactNode } from 'react';
import { FlatCollapsible } from '@/components/mountain-weather/FlatCollapsible';
import { SourceErrorNote } from '@/components/mountain-weather/SourceErrorNote';
import { SourceReceipt } from '@/components/mountain-weather/kit';
import type { PlaceGroundData } from '@/lib/mountain-weather/ground-access-types';
import { USDM_COUNTY_DROUGHT_DEF } from '@/lib/mountain-weather/readers/usdm-county-drought';

function SubBlock({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="border-t border-hairline pt-3 first:border-t-0 first:pt-0">
      <h3 className="text-meta font-bold">{title}</h3>
      <div className="mt-2 space-y-1">{children}</div>
    </div>
  );
}

function Field({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className={className}>
      <dt className="text-tag font-bold uppercase tracking-label text-ink-3">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

/** Flat land managers, trails, and county drought for the unified place page footer. */
export function PlaceLandAccessSection({ data }: { data: PlaceGroundData }) {
  const hasLand = data.landLinks.length > 0;
  const hasDrought = data.drought.data != null || data.drought.status !== 'error';
  if (!hasLand && !hasDrought) return null;

  return (
    <section className="panel scroll-mt-20">
      <FlatCollapsible
        title="Land and access"
        subtitle="Land managers · trail resources · county drought"
        defaultOpen={false}
        className="[&>button]:border-t-0"
      >
        {hasLand ? (
          <SubBlock title="Land &amp; trail resources">
            <ul className="list-inside list-disc text-sm">
              {data.landLinks.map((link) => (
                <li key={link.id}>
                  <a href={link.href} className="font-bold underline" target="_blank" rel="noopener noreferrer">
                    {link.label}
                  </a>{' '}
                  <span className="text-xs text-ink-2">({link.org})</span>
                </li>
              ))}
            </ul>
          </SubBlock>
        ) : null}

        <SubBlock title="County drought">
          {data.drought.status === 'error' ? (
            <SourceErrorNote label="County drought" href={data.drought.sourceUrl ?? USDM_COUNTY_DROUGHT_DEF.url} />
          ) : data.drought.data ? (
            <dl className="grid gap-1 text-sm sm:grid-cols-2">
              <Field label="County" value={`${data.drought.data.county}, ${data.drought.data.state}`} />
              <Field label="Week valid" value={`${data.drought.data.validStart} – ${data.drought.data.validEnd}`} />
              <Field label="Map date" value={data.drought.data.mapDate} />
              <Field label="Worst category present" value={data.drought.data.dominant} />
              <Field
                label="Share of county (D0–D4)"
                value={`None ${data.drought.data.nonePct}% · D0 ${data.drought.data.d0Pct}% · D1 ${data.drought.data.d1Pct}% · D2 ${data.drought.data.d2Pct}% · D3 ${data.drought.data.d3Pct}% · D4 ${data.drought.data.d4Pct}%`}
                className="sm:col-span-2"
              />
            </dl>
          ) : (
            <p className="text-sm text-ink-2">County-level drought information is unavailable for this place.</p>
          )}
          <SourceReceipt
            org={USDM_COUNTY_DROUGHT_DEF.org}
            product="U.S. Drought Monitor, county statistics"
            at={data.drought.issuedAt}
            verb="updated"
            status={data.drought.status}
            expectedEveryHours={USDM_COUNTY_DROUGHT_DEF.expectedEveryHours}
            href={data.drought.sourceUrl ?? USDM_COUNTY_DROUGHT_DEF.url}
          />
        </SubBlock>
      </FlatCollapsible>
    </section>
  );
}