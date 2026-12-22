import Link from 'next/link';
import { FlatCollapsible } from '@/components/mountain-weather/FlatCollapsible';
import { Icon } from '@/components/icons/Icon';
import type { DerivedCatalogLink } from '@/lib/pin-derived-near';

const M_PER_MI = 1609.344;

function milesLabel(distanceM: number): string {
  const mi = distanceM / M_PER_MI;
  if (mi < 0.1) return '0 mi';
  return `${mi % 1 === 0 ? mi : mi.toFixed(1)} mi`;
}

export function PlaceNearbyPeaksSection({ peaks }: { peaks: DerivedCatalogLink[] }) {
  if (peaks.length === 0) return null;
  return (
    <section className="panel scroll-mt-20">
      <FlatCollapsible
        title="Nearby peaks"
        subtitle={`${peaks.length} within ${milesLabel(Math.max(...peaks.map((peak) => peak.distanceM)))}`}
        defaultOpen={false}
        className="[&>button]:border-t-0"
      >
        <ul className="-mx-2.5 divide-y divide-hairline sm:-mx-3">
          {peaks.map((peak) => (
            <li key={peak.href}>
              <Link
                href={peak.href}
                className="ui-press flex items-center gap-2 px-2.5 py-2.5 text-sm leading-snug text-ink no-underline sm:px-3"
              >
                <Icon name="mountain" className="h-4 w-4 shrink-0 text-ink-3" />
                <span className="min-w-0 flex-1 font-bold underline">{peak.name}</span>
                <span className="shrink-0 text-caption font-bold tabular-nums text-ink-2">{milesLabel(peak.distanceM)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </FlatCollapsible>
    </section>
  );
}