import { SectionHeader } from '@/components/hub/SectionHeader';
import { AvalancheSection } from '@/components/mountain-weather/AvalancheSection';
import { readAvalancheHub } from '@/lib/mountain-weather/read-place-avalanche';

/** MWAC + NYSAC region bulletins on the Conditions Alerts tab. */
export async function AvalancheAlertsOverview() {
  const avalancheHub = await readAvalancheHub();
  const data = {
    binding: { centers: ['MWAC', 'NYSAC'], bindReason: '' },
    centers: [avalancheHub.mwac, avalancheHub.nysac],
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