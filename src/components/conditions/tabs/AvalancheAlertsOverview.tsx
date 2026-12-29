import { cache } from 'react';
import { SectionHeader } from '@/components/hub/SectionHeader';
import { AvalancheSection } from '@/components/mountain-weather/AvalancheSection';
import { rankAvalancheCenters } from '@/lib/mountain-weather/avalanche-display';
import { readAvalancheHub } from '@/lib/mountain-weather/read-place-avalanche';

/** Both slots on the tab ask for this, so read it once per page load. */
const readRankedCenters = cache(async () => {
  const hub = await readAvalancheHub();
  return rankAvalancheCenters([hub.mwac, hub.nysac]);
});

/**
 * MWAC + NYSAC region bulletins on the Conditions Alerts tab. The tab has a slot above the weather alerts and one
 * below: current bulletins fill the top one, and a quiet region (off-season, all expired) fills the bottom one.
 */
export async function AvalancheAlertsOverview({ slot }: { slot: 'top' | 'bottom' | 'only' }) {
  const { centers, leads } = await readRankedCenters();
  if (slot !== 'only' && leads !== (slot === 'top')) return null;
  const data = {
    binding: { centers: ['MWAC', 'NYSAC'], bindReason: '' },
    centers,
    avg: null,
  } satisfies Parameters<typeof AvalancheSection>[0]['data'];

  return (
    <section id="avalanche-overview" className="scroll-mt-24 space-y-4">
      <SectionHeader
        title="Region-wide avalanche overview"
        subtitle="Live bulletins from the Mount Washington and New York avalanche centers"
      />
      <AvalancheSection data={data} showAvg={false} showHeading={false} hubOverview />
    </section>
  );
}