'use client';

import { useMediaQuery } from '@/lib/use-media-query';
import { BACKCOUNTRY_LEGEND_ENTRIES, type BackcountryLegendEntry } from './backcountry-meta';

function Swatch({ entry }: { entry: BackcountryLegendEntry }) {
  if (entry.variant === 'fill') {
    return (
      <span
        aria-hidden
        className="inline-block h-2.5 w-4 shrink-0 rounded-sm border border-ink/30"
        style={{ backgroundColor: entry.color, opacity: 0.55 }}
      />
    );
  }
  if (entry.variant === 'line') {
    return (
      <span
        aria-hidden
        className="inline-block h-0 w-4 shrink-0 border-t-2 border-dashed"
        style={{ borderColor: entry.color }}
      />
    );
  }
  return (
    <span
      aria-hidden
      className="inline-block h-2.5 w-2.5 shrink-0 rounded-full border border-ink"
      style={{ backgroundColor: entry.color }}
    />
  );
}

function LegendList() {
  return (
    <ul aria-label="Backcountry map legend" className="flex flex-col gap-1">
      {BACKCOUNTRY_LEGEND_ENTRIES.map((entry) => (
        <li key={entry.id} className="flex items-center gap-2 text-caption leading-snug text-ink-2">
          <Swatch entry={entry} />
          <span>{entry.label}</span>
        </li>
      ))}
    </ul>
  );
}

export function BackcountryLegend() {
  const compact = useMediaQuery('(max-width: 767px)', false);

  if (compact) {
    return (
      <details className="ui-panel max-w-[12.5rem] rounded-panel bg-surface/90 px-2 py-1.5 shadow-panel">
        <summary className="cursor-pointer list-none text-caption font-bold uppercase text-ink [&::-webkit-details-marker]:hidden">
          Legend
        </summary>
        <div className="mt-1.5 border-t border-hairline pt-1.5">
          <LegendList />
        </div>
      </details>
    );
  }

  return (
    <div className="ui-panel max-w-[13rem] rounded-panel bg-surface/90 px-2.5 py-2 shadow-panel">
      <p className="mb-1.5 text-caption font-bold uppercase text-ink">Legend</p>
      <LegendList />
    </div>
  );
}