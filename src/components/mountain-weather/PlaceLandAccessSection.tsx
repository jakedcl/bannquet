import type { ReactNode } from 'react';
import { FlatCollapsible } from '@/components/mountain-weather/FlatCollapsible';
import { SourceErrorNote } from '@/components/mountain-weather/SourceErrorNote';
import { SourceReceipt } from '@/components/mountain-weather/kit';
import type { PageSources } from '@/lib/mountain-weather/page-sources';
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

function LinkList({ links }: { links: { href: string; label: string; org: string }[] }) {
  return (
    <ul className="list-inside list-disc text-sm">
      {links.map((link) => (
        <li key={link.href}>
          <a href={link.href} className="font-bold underline" target="_blank" rel="noopener noreferrer">
            {link.label}
          </a>{' '}
          <span className="text-xs text-ink-2">({link.org})</span>
        </li>
      ))}
    </ul>
  );
}

/** "More resources": land managers, trails, useful links the page does not read, and county drought. */
export function PlaceLandAccessSection({
  data,
  usefulLinks,
  snowLinks = [],
}: {
  data: PlaceGroundData | null;
  usefulLinks: PageSources['links'];
  snowLinks?: { href: string; label: string; org: string }[];
}) {
  const landLinks = data?.landLinks ?? [];
  const drought = data?.drought ?? null;
  const hasDrought = drought != null && (drought.data != null || drought.status !== 'error');
  if (landLinks.length === 0 && usefulLinks.length === 0 && snowLinks.length === 0 && !hasDrought) return null;

  return (
    <section className="panel scroll-mt-20">
      <FlatCollapsible
        title="More resources"
        subtitle="Land managers · trail resources · snow links · useful links · county drought"
        defaultOpen={false}
        className="[&>button]:border-t-0"
      >
        {landLinks.length > 0 ? (
          <SubBlock title="Land and trail resources">
            <LinkList links={landLinks} />
          </SubBlock>
        ) : null}

        {snowLinks.length > 0 ? (
          <SubBlock title="Snow and winter links">
            <LinkList links={snowLinks} />
          </SubBlock>
        ) : null}

        {usefulLinks.length > 0 ? (
          <SubBlock title="Other useful links">
            <LinkList links={usefulLinks} />
          </SubBlock>
        ) : null}

        {drought ? (
          <SubBlock title="County drought">
            {drought.status === 'error' ? (
              <SourceErrorNote label="County drought" href={drought.sourceUrl ?? USDM_COUNTY_DROUGHT_DEF.url} />
            ) : drought.data ? (
              <dl className="grid gap-1 text-sm sm:grid-cols-2">
                <Field label="County" value={`${drought.data.county}, ${drought.data.state}`} />
                <Field label="Week valid" value={`${drought.data.validStart} – ${drought.data.validEnd}`} />
                <Field label="Map date" value={drought.data.mapDate} />
                <Field label="Worst category present" value={drought.data.dominant} />
                <Field
                  label="Share of county (D0–D4)"
                  value={`None ${drought.data.nonePct}% · D0 ${drought.data.d0Pct}% · D1 ${drought.data.d1Pct}% · D2 ${drought.data.d2Pct}% · D3 ${drought.data.d3Pct}% · D4 ${drought.data.d4Pct}%`}
                  className="sm:col-span-2"
                />
              </dl>
            ) : (
              <p className="text-sm text-ink-2">County-level drought information is unavailable for this place.</p>
            )}
            <SourceReceipt
              org={USDM_COUNTY_DROUGHT_DEF.org}
              product="U.S. Drought Monitor, county statistics"
              at={drought.issuedAt}
              verb="updated"
              status={drought.status}
              expectedEveryHours={USDM_COUNTY_DROUGHT_DEF.expectedEveryHours}
              href={drought.sourceUrl ?? USDM_COUNTY_DROUGHT_DEF.url}
            />
          </SubBlock>
        ) : null}
      </FlatCollapsible>
    </section>
  );
}