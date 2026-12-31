import { FlatCollapsible } from '@/components/mountain-weather/FlatCollapsible';
import { PlaceNearbyPeaksList } from '@/components/mountain-weather/PlaceNearbyPeaksList';
import { SourceErrorNote } from '@/components/mountain-weather/SourceErrorNote';
import { RECEIPT_DOT, RECEIPT_WORD, receiptState } from '@/components/mountain-weather/kit';
import type { DerivedCatalogLink } from '@/lib/pin-derived-near';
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
  const state = receiptState({
    status: drought.status,
    at: drought.issuedAt,
    expectedEveryHours: USDM_COUNTY_DROUGHT_DEF.expectedEveryHours,
  });
  // The reader's own address answers in raw data, so people get the state's map page.
  const href = drought.data
    ? `https://droughtmonitor.unl.edu/CurrentMap/StateDroughtMonitor.aspx?${drought.data.state}`
    : 'https://droughtmonitor.unl.edu/';
  return (
    <div className="border-t border-hairline pt-3">
      {/* The source is the title, so there is no separate credit line under the numbers. */}
      <h3 className="text-meta font-bold">
        <span className={`mr-1.5 inline-block h-2 w-2 rounded-full ${RECEIPT_DOT[state]}`} title={RECEIPT_WORD[state]} aria-hidden="true" />
        <span className="sr-only">{RECEIPT_WORD[state]}. </span>
        <a href={href} className="underline" target="_blank" rel="noopener noreferrer">
          {USDM_COUNTY_DROUGHT_DEF.org}
        </a>
      </h3>
      {drought.status === 'error' ? (
        <SourceErrorNote label="County drought" href={href} />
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
    </div>
  );
}

/** Collapsed footer: nearby peaks, reference links that do not belong on a tab, plus county drought. */
export function PlaceMoreLinksSection({
  peaks,
  links,
  snowLinks,
  data,
}: {
  peaks: DerivedCatalogLink[];
  links: PlaceAlsoSeeLink[];
  snowLinks: PlaceAlsoSeeLink[];
  data: PlaceGroundData | null;
}) {
  const drought = data?.drought ?? null;
  const hasDrought = drought != null && (drought.data != null || drought.status !== 'error');
  if (peaks.length === 0 && links.length === 0 && snowLinks.length === 0 && !hasDrought) return null;
  const subtitle = [peaks.length > 0 ? 'nearby peaks' : null, snowLinks.length > 0 ? 'snow links' : null, links.length > 0 ? 'reference links' : null, drought ? 'county drought' : null]
    .filter(Boolean)
    .join(', ');

  return (
    <section className="panel scroll-mt-20">
      <FlatCollapsible
        title="More links"
        subtitle={subtitle.charAt(0).toUpperCase() + subtitle.slice(1)}
        defaultOpen={false}
        className="[&>button]:border-t-0"
      >
        <div className="space-y-3">
          <PlaceNearbyPeaksList peaks={peaks} />
          {snowLinks.length > 0 ? (
            <div>
              <h3 className="mb-1 text-meta font-bold">Snow</h3>
              <LinkList links={snowLinks} />
            </div>
          ) : null}
          {links.length > 0 ? <LinkList links={links} /> : null}
          {drought ? <CountyDroughtBlock drought={drought} /> : null}
        </div>
      </FlatCollapsible>
    </section>
  );
}