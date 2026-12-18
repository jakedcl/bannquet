import type { ReactNode } from 'react';
import { CollapsibleSection } from '@/components/mountain-weather/CollapsibleSection';
import { MapOutlookLinks } from '@/components/mountain-weather/MapOutlookLinks';
import { OfficialMapDropdownCard } from '@/components/mountain-weather/OfficialMapDropdownCard';
import { SourceReceipt } from '@/components/mountain-weather/kit';
import type { OutlookLink } from '@/lib/mountain-weather/map-types';
import {
  SNOW_MAPS_SECTION_HEADING,
  SOURCE_GROUP_DISPLAY_ORDER,
  SOURCE_GROUP_HEADINGS,
  bundleHasOfficialCards,
  groupOfficialMapsBundle,
  outlookOrgToSourceKey,
  type SourceMapGroup,
} from '@/lib/mountain-weather/official-maps/source-groups';
import type { OfficialMapCard, OfficialMapsBundle } from '@/lib/mountain-weather/official-maps/types';

function SourceSectionBlock({
  heading,
  subtitle,
  cards,
  emphasizeSourceOnCards,
  footer,
}: {
  heading: string;
  subtitle?: string;
  cards: OfficialMapCard[];
  emphasizeSourceOnCards?: boolean;
  footer?: ReactNode;
}) {
  if (!cards.length && !footer) return null;
  return (
    <section className="space-y-3">
      <div>
        <h3 className="text-sm font-bold uppercase tracking-wide">{heading}</h3>
        {subtitle ? <p className="text-xs text-ink-2">{subtitle}</p> : null}
      </div>
      {cards.length ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {cards.map((card) => (
            <OfficialMapDropdownCard
              key={card.product.id}
              card={card}
              emphasizeSource={emphasizeSourceOnCards}
            />
          ))}
        </div>
      ) : null}
      {footer}
    </section>
  );
}

function outlookLinksForGroup(links: OutlookLink[] | undefined, groupKey: string): OutlookLink[] {
  if (!links?.length) return [];
  return links.filter((link) => outlookOrgToSourceKey(link.org) === groupKey);
}

function insertSourcePlaceholder(groups: SourceMapGroup[], key: string): SourceMapGroup[] {
  if (groups.some((s) => s.key === key)) return groups;
  const heading = SOURCE_GROUP_HEADINGS[key] ?? key;
  const placeholder: SourceMapGroup = { key, heading, cards: [] };
  const order = SOURCE_GROUP_DISPLAY_ORDER.indexOf(key);
  if (order < 0) return [...groups, placeholder];
  const next = [...groups];
  const at = next.findIndex((s) => SOURCE_GROUP_DISPLAY_ORDER.indexOf(s.key) > order);
  next.splice(at < 0 ? next.length : at, 0, placeholder);
  return next;
}

function sourceKeysForOutlookLinks(links: OutlookLink[] | undefined): string[] {
  if (!links?.length) return [];
  const keys = new Set<string>();
  for (const link of links) {
    const key = outlookOrgToSourceKey(link.org);
    // SPC outlook links + images render in MapsSection, not this panel.
    if (key && key !== 'spc') keys.add(key);
  }
  return [...keys];
}

export function OfficialMapsPanel({
  bundle,
  failedNote,
  snowSubset,
  omitSourceKeys,
  outlookLinks,
  sourceExtras,
}: {
  bundle: OfficialMapsBundle;
  failedNote?: boolean;
  /** Snow hub/tab: Snow section plus collapsed non-snow maps by source. */
  snowSubset?: boolean;
  /** Source groups rendered outside this panel (e.g. live GOES tiles). */
  omitSourceKeys?: string[];
  /** Long-range / outlook product links slotted under matching source headings. */
  outlookLinks?: OutlookLink[];
  /** Extra UI merged into a source section (e.g. NWS active alerts under National Weather Service). */
  sourceExtras?: Partial<Record<string, ReactNode>>;
}) {
  const noOfficialCards = !bundleHasOfficialCards(bundle);
  const grouped = groupOfficialMapsBundle(bundle, { omitSourceKeys });

  const keysToEnsure = new Set<string>([
    ...Object.keys(sourceExtras ?? {}),
    ...sourceKeysForOutlookLinks(outlookLinks),
  ]);
  let sourcesWithExtras: SourceMapGroup[] = [...grouped.sources];
  for (const key of keysToEnsure) {
    sourcesWithExtras = insertSourcePlaceholder(sourcesWithExtras, key);
  }

  const sourceSections = sourcesWithExtras.map((group) => {
    const links = outlookLinksForGroup(outlookLinks, group.key);
    const extra = sourceExtras?.[group.key];
    const footer = (
      <>
        {links.length ? <MapOutlookLinks links={links} /> : null}
        {extra}
      </>
    );
    const hasFooter = links.length > 0 || extra;
    return (
      <SourceSectionBlock
        key={group.key}
        heading={group.heading}
        cards={group.cards}
        footer={hasFooter ? footer : undefined}
      />
    );
  });

  const moreOfficial =
    snowSubset && sourcesWithExtras.length ? (
      <CollapsibleSection title="More official maps" subtitle="Extra graphics by source" defaultOpen={false}>
        <div className="space-y-4">{sourceSections}</div>
      </CollapsibleSection>
    ) : (
      sourceSections
    );

  return (
    <section className="space-y-4">
      {noOfficialCards ? (
        <p className="text-sm text-ink-2">
          No official map graphics resolved right now. Sources may be between issuances or temporarily unavailable.
        </p>
      ) : null}

      {grouped.snow.length ? (
        <SourceSectionBlock
          heading={SNOW_MAPS_SECTION_HEADING}
          subtitle={
            snowSubset
              ? 'From several NOAA and NWS sources · source on each card'
              : 'Forecasts and analyses from several offices, grouped here so you can compare snow products in one place.'
          }
          cards={grouped.snow}
          emphasizeSourceOnCards
        />
      ) : null}

      {moreOfficial}

      {failedNote && bundle.failedProductIds.length ? (
        <p className="text-xs text-ink-2">
          {bundle.failedProductIds.length} configured map{bundle.failedProductIds.length === 1 ? '' : 's'} failed HTTP check
          and {bundle.failedProductIds.length === 1 ? 'was' : 'were'} skipped.
        </p>
      ) : null}
      {!snowSubset ? (
        <SourceReceipt
          org="Various NOAA/NWS sources"
          product="Official forecast and analysis graphics"
          href="https://www.weather.gov"
          linkLabel="weather.gov"
        />
      ) : null}
    </section>
  );
}