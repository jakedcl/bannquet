import type { ReactNode } from 'react';
import {
  formatFishingProvenance,
  type FishingProvenanceInput,
} from '@/lib/fishing/data-provenance';

/** Short uniform label: data kind, source, station, distance, as-of. */
export function FishingProvenance({
  provenance,
  className = '',
}: {
  provenance: FishingProvenanceInput;
  className?: string;
}) {
  const line = formatFishingProvenance(provenance);
  return (
    <p className={`text-caption leading-snug text-ink-2 ${className}`.trim()} title={line}>
      {line}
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
      {children}
    </p>
  );
}