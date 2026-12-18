import { OfficialMapDropdownCard } from '@/components/mountain-weather/OfficialMapDropdownCard';
import { SourceReceipt } from '@/components/mountain-weather/kit';
import {
  SNOW_MAPS_SECTION_HEADING,
  bundleHasOfficialCards,
  groupOfficialMapsBundle,
} from '@/lib/mountain-weather/official-maps/source-groups';
import type { OfficialMapCard, OfficialMapsBundle } from '@/lib/mountain-weather/official-maps/types';

function SourceSectionBlock({
  heading,
  subtitle,
  cards,
  emphasizeSourceOnCards,
}: {
  heading: string;
  subtitle?: string;
  cards: OfficialMapCard[];
  emphasizeSourceOnCards?: boolean;
}) {
  if (!cards.length) return null;
  return (
    <section className="space-y-3">
      <div>
        <h3 className="text-sm font-bold uppercase tracking-wide">{heading}</h3>
        {subtitle ? <p className="text-xs text-ink-2">{subtitle}</p> : null}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {cards.map((card) => (
          <OfficialMapDropdownCard
            key={card.product.id}
            card={card}
            emphasizeSource={emphasizeSourceOnCards}
          />
        ))}
      </div>
    </section>
  );
}

export function OfficialMapsPanel({
  bundle,
  failedNote,
  snowSubset,
  omitSourceKeys,
}: {
  bundle: OfficialMapsBundle;
  failedNote?: boolean;
  /** Snow hub/tab: only the combined snow section. */
  snowSubset?: boolean;
  /** Source groups rendered outside this panel (e.g. live GOES tiles). */
  omitSourceKeys?: string[];
}) {
  if (!bundleHasOfficialCards(bundle)) {
    return (
      <p className="text-sm text-ink-2">
        No official map graphics resolved right now. Sources may be between issuances or temporarily unavailable.
      </p>
    );
  }

  const grouped = groupOfficialMapsBundle(bundle, {
    snowOnly: snowSubset,
    omitSourceKeys,
  });

  return (
    <section className="space-y-4">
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

      {grouped.sources.map((group) => (
        <SourceSectionBlock key={group.key} heading={group.heading} cards={group.cards} />
      ))}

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