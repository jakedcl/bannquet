import Link from 'next/link';
import type { DerivedCatalogLink } from '@/lib/pin-derived-near';

export function PlaceNearbyPeaksSection({ peaks }: { peaks: DerivedCatalogLink[] }) {
  if (peaks.length === 0) return null;
  return (
    <section className="panel scroll-mt-20">
      <header className="border-b border-hairline px-2.5 py-2 sm:px-3 sm:py-2.5">
        <h2 className="font-heading text-tag font-bold uppercase tracking-wide text-ink-2">Nearby peaks</h2>
        <p className="mt-0.5 text-caption text-ink-2">Within about 3 km (derived)</p>
      </header>
      <ul className="divide-y divide-hairline">
        {peaks.map((peak) => (
          <li key={peak.href}>
            <Link
              href={peak.href}
              className="ui-press block px-2.5 py-2.5 text-sm font-bold leading-snug text-ink no-underline sm:px-3"
            >
              {peak.name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}