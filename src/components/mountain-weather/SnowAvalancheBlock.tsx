import { CollapsibleSection } from '@/components/mountain-weather/CollapsibleSection';
import { SourceReceipt } from '@/components/mountain-weather/kit';
import type { PlaceAvalancheData } from '@/lib/mountain-weather/read-place-avalanche';
import { AvalancheSection } from '@/components/mountain-weather/AvalancheSection';

/** Short avalanche block for the Snow tab: MWAC where it applies; honest notes elsewhere. */
export function SnowAvalancheBlock({
  data,
  adirondackPlace,
}: {
  data: PlaceAvalancheData | null;
  adirondackPlace: boolean;
}) {
  if (!data) {
    return (
      <CollapsibleSection title="Avalanche" subtitle="No forecast center for this area" defaultOpen>
        <p className="text-sm">
          No National Avalanche Center issues a mountain avalanche forecast for this place. Off-season does not mean low
          danger — read terrain, recent snow and local reports.
        </p>
      </CollapsibleSection>
    );
  }

  const mwac = data.centers.find((c) => c.data?.centerId === 'MWAC');
  const nysac = data.centers.find((c) => c.data?.centerId === 'NYSAC');

  if (adirondackPlace) {
    return (
      <CollapsibleSection title="Avalanche" subtitle="No Adirondack avalanche forecast center" defaultOpen>
        <p className="text-sm">
          There is no official Adirondack avalanche forecast (NYSAC on avalanche.org is DEC guidance, not a rated
          forecast). The Mount Washington Avalanche Center covers the White Mountains only. Use the stakes and field
          reports on this tab, DEC’s backcountry messages, and the Adirondack Avalanche Project link below. Off-season does
          not mean low danger.
        </p>
        {nysac?.data ? (
          <p className="mt-2 text-xs text-ink-2">
            NY DEC map-layer guidance (not a danger rating):{' '}
            {nysac.data.bottomLine ?? nysac.data.discussion ?? 'See the DEC link in Stakes / links.'}
          </p>
        ) : null}
        <SourceReceipt
          org="NY DEC"
          product="Winter backcountry conditions (not an avalanche forecast)"
          href={nysac?.sourceUrl ?? 'https://dec.ny.gov/'}
        />
      </CollapsibleSection>
    );
  }

  if (mwac) {
    return <AvalancheSection data={{ ...data, centers: [mwac] }} showAvg={false} />;
  }

  return <AvalancheSection data={data} showAvg={false} />;
}