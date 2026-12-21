import type { ResolvedMapVariant } from '@/lib/mountain-weather/official-maps/types';

/** Factual fine print: official name, issuing office, what the map is / is not, last updated. */
export function MapProductHonestPrint({
  resolved,
  compact,
}: {
  resolved: ResolvedMapVariant;
  /** Radar primary snow: drop long NDFD period timing lines so cards align in the grid. */
  compact?: boolean;
}) {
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
      {compact ? null : <p>{resolved.description}</p>}
      {!compact && resolved.periodTimingNote ? <p>{resolved.periodTimingNote}</p> : null}
      {compact ? null : <p>{updated}</p>}
    </div>
  );
}