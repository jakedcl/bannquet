import { Card } from '@/components/hub/Card';
import { FishingRows } from '@/components/fishing/FishingRows';
import { FishingProvenance } from '@/components/fishing/FishingProvenance';
import { ADVISORIES_CHECKED, ADVISORIES_SOURCE, adviceFor, waterBody } from '@/lib/fishing/advisories';
import { curatedProvenance } from '@/lib/fishing/data-provenance';
import { MARINE_REGS_CHECKED, MARINE_REGS_SOURCE, regulationsToday } from '@/lib/fishing/marine-regs';
import {
  isNyJurisdiction,
  jurisdictionForState,
  officialConsumptionLinks,
  officialSaltwaterRulesLinks,
  type OfficialRulesLink,
} from '@/lib/fishing/saltwater-jurisdiction';

function Links({ links }: { links: OfficialRulesLink[] }) {
  return (
    <ul className="mt-3 space-y-2 text-sm">
      {links.map((link) => (
        <li key={link.href}>
          <a href={link.href} target="_blank" rel="noopener noreferrer" className="font-bold underline">
            {link.label}
          </a>
        </li>
      ))}
    </ul>
  );
}

/**
 * Size and bag limits and eat-safe advice. Curated tables exist for New York only, so every other
 * state gets its official links instead of an empty panel.
 */
export function SaltwaterRules({
  stateLabel,
  waterId,
  now,
}: {
  stateLabel: string;
  waterId: string | null;
  now: number;
}) {
  const jurisdiction = jurisdictionForState(stateLabel);
  const rulesLinks = officialSaltwaterRulesLinks(jurisdiction);
  const consumptionLinks = officialConsumptionLinks(jurisdiction);

  if (!isNyJurisdiction(jurisdiction)) {
    return (
      <Card title="Rules and eat-safe">
        <p className="text-sm text-ink-2">
          Bannquet keeps no size, bag or advisory tables for {stateLabel && stateLabel !== '—' ? stateLabel : 'this state'}.
          Use the official pages.
        </p>
        <Links links={[...rulesLinks, ...consumptionLinks]} />
      </Card>
    );
  }

  const water = waterId ? waterBody(waterId) : null;
  const advice = waterId ? adviceFor(waterId) : [];
  return (
    <>
      <Card title="In season now (NY)">
        <FishingRows
          rows={regulationsToday(now).map((row) => ({
            id: row.id,
            name: row.name,
            detail: row.status,
            extra: `${row.size} · ${row.bag}`,
          }))}
          headers={{ name: 'Species', detail: 'Status', extra: 'Size and bag' }}
          empty="No regulations listed."
        />
        <FishingProvenance
          className="mt-3"
          provenance={curatedProvenance('NYS DEC recreational saltwater regulations', MARINE_REGS_CHECKED)}
        />
        <p className="mt-1 text-sm text-ink-2">Not legal advice.</p>
        <Links links={[{ label: 'NYS DEC recreational saltwater regulations', href: MARINE_REGS_SOURCE }]} />
      </Card>
      <Card title="Eat safe (NY)">
        {water && advice.length > 0 ? (
          <>
            <p className="mb-3 text-sm font-bold">{water.name}</p>
            <FishingRows
              rows={advice.map((row) => ({
                id: row.id,
                name: row.fish,
                detail: row.general,
                extra: row.sensitive,
              }))}
              headers={{ name: 'Fish', detail: 'General', extra: 'Sensitive' }}
              empty="No advisory for this water."
            />
            <FishingProvenance
              className="mt-3"
              provenance={curatedProvenance('NYS DOH fish advisories (New York City marine waters)', ADVISORIES_CHECKED)}
            />
            <p className="mt-1 text-sm text-ink-2">
              Sensitive: people who can become pregnant, under 50, and children under 15. Do not eat crab or lobster tomalley.
            </p>
          </>
        ) : (
          <p className="text-sm text-ink-2">
            — Bannquet has not matched this spot to a NYS DOH water body yet. Check the official advisory for the water
            you fish.
          </p>
        )}
        <Links links={consumptionLinks.length > 0 ? consumptionLinks : [{ label: 'NYS DOH fish advisories', href: ADVISORIES_SOURCE }]} />
      </Card>
    </>
  );
}
