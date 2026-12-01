import { BulletinsSection } from '@/components/mountain-weather/BulletinsSection';
import { ForecastCollapsibleSection } from '@/components/mountain-weather/ForecastPanel';
import type { OfficeBulletinBundle } from '@/lib/mountain-weather/read-office-bulletins';

export function ScopeBulletinsSection({ bundles }: { bundles: OfficeBulletinBundle[] }) {
  if (bundles.length === 0) return null;
  if (bundles.length === 1) {
    return <BulletinsSection bundle={bundles[0]} />;
  }

  const anchor = bundles.find((b) => b.afd.issuedAt) ?? bundles[0];

  return (
    <ForecastCollapsibleSection
      title="Bulletins"
      meta={{
        product: 'Area Forecast Discussion (AFD)',
        org: 'National Weather Service',
        description: 'What the forecasters are saying for this state or region',
        issuedAt: anchor.afd.issuedAt,
        verb: 'issued',
        detail: `${bundles.length} NWS offices cover this area`,
      }}
      defaultOpen={false}
    >
      <div className="space-y-4">
        {bundles.map((bundle) => (
          <div key={bundle.office}>
            <BulletinsSection bundle={bundle} labeledByOffice />
          </div>
        ))}
      </div>
    </ForecastCollapsibleSection>
  );
}