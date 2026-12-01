import type { ResolvedMapVariant } from '@/lib/mountain-weather/official-maps/types';

/** Factual fine print: official name, issuing office, what the map is / is not, last updated. */
export function MapProductHonestPrint({ resolved }: { resolved: ResolvedMapVariant }) {
  const updated =
    resolved.lastModifiedEt != null
      ? `Last updated ${resolved.lastModifiedEt}${resolved.stale ? ' · graphic may be stale' : ''}`
      : 'Last updated time not in HTTP headers';
  return (
    <div className="space-y-0.5 text-xs leading-snug text-ink-2">
      <p>
        <span className="font-bold">{resolved.officialProductName}</span>
        {' · '}
        {resolved.operator}
      </p>
      <p>{resolved.description}</p>
      {resolved.periodTimingNote ? <p>{resolved.periodTimingNote}</p> : null}
      <p>{updated}</p>
    </div>
  );
}