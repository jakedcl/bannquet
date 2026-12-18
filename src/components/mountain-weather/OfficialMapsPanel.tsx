import { CollapsibleSection } from '@/components/mountain-weather/CollapsibleSection';
import { OfficialMapDropdownCard } from '@/components/mountain-weather/OfficialMapDropdownCard';
import { SourceReceipt } from '@/components/mountain-weather/kit';
import {
  bundleHasOfficialMapCards,
  officialMapGroupsBySource,
  SNOW_SECTION_TITLE,
} from '@/lib/mountain-weather/official-maps/map-display-layout';
import {
  QUESTION_SECTION_ORDER,
  QUESTION_SECTION_TITLES,
  type QuestionSection,
} from '@/lib/mountain-weather/official-maps/product-defs';
import type { OfficialMapCard, OfficialMapsBundle } from '@/lib/mountain-weather/official-maps/types';

function QuestionSectionBlock({
  sectionId,
  cards,
}: {
  sectionId: QuestionSection;
  cards: OfficialMapCard[];
}) {
  if (!cards.length) return null;
  return (
    <section className="space-y-3">
      <h3 className="text-sm font-bold uppercase tracking-wide">{QUESTION_SECTION_TITLES[sectionId]}</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        {cards.map((card) => (
          <OfficialMapDropdownCard key={card.product.id} card={card} />
        ))}
      </div>
    </section>
  );
}

function SourceGroupBlock({
  title,
  cards,
  showSourceOnCards,
}: {
  title: string;
  cards: OfficialMapCard[];
  showSourceOnCards?: boolean;
}) {
  if (!cards.length) return null;
  return (
    <section className="space-y-3">
      <h3 className="text-sm font-bold uppercase tracking-wide">{title}</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        {cards.map((card) => (
          <OfficialMapDropdownCard
            key={card.product.id}
            card={card}
            showSourceLabel={showSourceOnCards}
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
}: {
  bundle: OfficialMapsBundle;
  failedNote?: boolean;
  /** Snow tab: only show "What's coming" main dropdowns + collapsed more. */
  snowSubset?: boolean;
}) {
  if (!bundleHasOfficialMapCards(bundle)) {
    return (
      <p className="text-sm text-ink-2">
        No official map graphics resolved right now. Sources may be between issuances or temporarily unavailable.
      </p>
    );
  }

  if (snowSubset) {
    const mainSections = ['falling', 'coming'] as QuestionSection[];
    return (
      <section className="space-y-4">
        {mainSections.map((sectionId) => (
          <QuestionSectionBlock key={`main-${sectionId}`} sectionId={sectionId} cards={bundle.mainBySection[sectionId]} />
        ))}

        <CollapsibleSection title="More official maps" subtitle="Extra graphics by topic" defaultOpen={false}>
          <div className="space-y-4">
            {QUESTION_SECTION_ORDER.map((sectionId) => (
              <QuestionSectionBlock
                key={`more-${sectionId}`}
                sectionId={sectionId}
                cards={bundle.moreBySection[sectionId]}
              />
            ))}
          </div>
        </CollapsibleSection>
      </section>
    );
  }

  const groups = officialMapGroupsBySource(bundle);

  return (
    <section className="space-y-4">
      {groups.map((group) => (
        <SourceGroupBlock
          key={group.id}
          title={group.title}
          cards={group.cards}
          showSourceOnCards={group.title === SNOW_SECTION_TITLE}
        />
      ))}

      {failedNote && bundle.failedProductIds.length ? (
        <p className="text-xs text-ink-2">
          {bundle.failedProductIds.length} configured map{bundle.failedProductIds.length === 1 ? '' : 's'} failed HTTP check
          and {bundle.failedProductIds.length === 1 ? 'was' : 'were'} skipped.
        </p>
      ) : null}
      <SourceReceipt org="Various NOAA/NWS sources" product="Official forecast and analysis graphics" href="https://www.weather.gov" linkLabel="weather.gov" />
    </section>
  );
}