import { FlatCollapsible } from '@/components/mountain-weather/FlatCollapsible';
import { SourceErrorNote } from '@/components/mountain-weather/SourceErrorNote';
import { SourceReceipt } from '@/components/mountain-weather/kit';
import type { PlaceAlsoSeeLink } from '@/lib/mountain-weather/place-also-see';
import type { PlaceGroundData } from '@/lib/mountain-weather/ground-access-types';
import { USDM_COUNTY_DROUGHT_DEF } from '@/lib/mountain-weather/readers/usdm-county-drought';

function LinkList({ links }: { links: PlaceAlsoSeeLink[] }) {
  return (
    <ul className="list-inside list-disc text-sm">
      {links.map((link) => (
        <li key={link.href}>
          <a href={link.href} className="font-bold underline" target="_blank" rel="noopener noreferrer">
            {link.label}
          </a>
        </li>
      ))}
    </ul>
  );
}

function CountyDroughtBlock({ drought }: { drought: NonNullable<PlaceGroundData['drought']> }) {
  return (
    <div className="border-t border-hairline pt-3">
      <h3 className="text-meta font-bold">County drought</h3>
      {drought.status === 'error' ? (
        <SourceErrorNote label="County drought" href={drought.sourceUrl ?? USDM_COUNTY_DROUGHT_DEF.url} />
      ) : drought.data ? (
        <dl className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-tag font-bold uppercase tracking-label text-ink-3">County</dt>
            <dd>{`${drought.data.county}, ${drought.data.state}`}</dd>
          </div>
          <div>
            <dt className="text-tag font-bold uppercase tracking-label text-ink-3">Week valid</dt>
            <dd>{`${drought.data.validStart} – ${drought.data.validEnd}`}</dd>
          </div>
          <div>
            <dt className="text-tag font-bold uppercase tracking-label text-ink-3">Map date</dt>
            <dd>{drought.data.mapDate}</dd>
          </div>
          <div>
            <dt className="text-tag font-bold uppercase tracking-label text-ink-3">Worst category present</dt>
            <dd>{drought.data.dominant}</dd>
          </div>
        </dl>
      ) : (
        <p className="mt-2 text-sm text-ink-2">County-level drought information is unavailable for this place.</p>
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
    </div>
  );
}

/** Collapsed footer: reference links that do not belong on a tab, plus county drought. */
export function PlaceMoreLinksSection({
  links,
  data,
}: {
  links: PlaceAlsoSeeLink[];
  data: PlaceGroundData | null;
}) {
  const drought = data?.drought ?? null;
  const hasDrought = drought != null && (drought.data != null || drought.status !== 'error');
  if (links.length === 0 && !hasDrought) return null;

  return (
    <section className="panel scroll-mt-20">
      <FlatCollapsible
        title="More links"
        subtitle="DEC, drought monitor, NWS office, and other references"
        defaultOpen={false}
        className="[&>button]:border-t-0"
      >
        {links.length > 0 ? <LinkList links={links} /> : null}
        {drought ? <CountyDroughtBlock drought={drought} /> : null}
      </FlatCollapsible>
    </section>
  );
}