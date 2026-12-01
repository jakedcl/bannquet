import type { ReactNode } from 'react';
import Link from 'next/link';
import {
  FISHING_PROVENANCE_DOC_PATH,
  formatFishingProvenance,
  type FishingProvenanceInput,
} from '@/lib/fishing/data-provenance';

/** Short uniform label: data kind, source, station, distance, as-of. */
export function FishingProvenance({
  provenance,
  className = '',
  showDocLink = false,
}: {
  provenance: FishingProvenanceInput;
  className?: string;
  /** Gauge and saltwater condition panels link to the on-site summary. */
  showDocLink?: boolean;
}) {
  const line = formatFishingProvenance(provenance);
  return (
    <p className={`text-caption leading-snug text-ink-2 ${className}`.trim()} title={line}>
      {line}
      {showDocLink ? (
        <>
          {' '}
          <Link href={FISHING_PROVENANCE_DOC_PATH} className="underline">
            Data sources
          </Link>
        </>
      ) : null}
    </p>
  );
}

export function FishingProvenanceFootnote({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <p className={`text-caption leading-snug text-ink-2 ${className}`.trim()}>
      {children}{' '}
      <Link href={FISHING_PROVENANCE_DOC_PATH} className="underline">
        Full data inventory
      </Link>
    </p>
  );
}