import type { FishingProvenanceInput } from '@/lib/fishing/data-provenance';
import { FishingProvenance } from '@/components/fishing/FishingProvenance';

export function FishingMetric({
  label,
  value,
  detail,
  provenance,
}: {
  label: string;
  value: string;
  detail?: string | null;
  provenance?: FishingProvenanceInput | null;
}) {
  return (
    <div className="well min-w-0 bg-white px-2 py-2">
      <p className="text-xs font-bold uppercase">{label}</p>
      <p className="break-words text-sm font-bold">{value}</p>
      {detail ? <p className="break-words text-xs text-ink-2">{detail}</p> : null}
      {provenance ? <FishingProvenance provenance={provenance} className="mt-1" /> : null}
    </div>
  );
}