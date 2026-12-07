'use client';

import { useMediaQuery } from '@/lib/use-media-query';
import { fishingLegendByGroup, type FishingLegendEntry } from './fishing-meta';
import { FISHING_LEGEND_UI_ENTRIES } from './fishing-legend-controls';

function Swatch({ entry }: { entry: FishingLegendEntry }) {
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
  if (entry.variant === 'ring') {
    return (
      <span
        aria-hidden
        className="inline-block h-2.5 w-2.5 shrink-0 rounded-full border-2 bg-surface"
        style={{ borderColor: entry.color }}
      />
    );
  }
  if (entry.variant === 'depth') {
    return (
      <span
        aria-hidden
        className="inline-block h-2.5 w-4 shrink-0 rounded-sm border border-ink"
        style={{
          background: `linear-gradient(to bottom, ${entry.color} 55%, rgba(26, 107, 138, 0.25) 55%)`,
        }}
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
    <div aria-label="Fishing map legend" className="flex flex-col gap-2">
      {fishingLegendByGroup(FISHING_LEGEND_UI_ENTRIES).map((group) => (
        <section key={group.id} aria-label={group.label}>
          <h3 className="mb-0.5 text-caption font-bold uppercase text-ink">{group.label}</h3>
          <ul className="flex flex-col gap-1">
            {group.entries.map((entry) => (
              <li key={entry.id} className="flex items-center gap-2 text-caption leading-snug text-ink-2">
                <Swatch entry={entry} />
                <span>{entry.label}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** Dot colors and depth key for the Fishing basemap (reusable on any map). */
export function FishingLegend() {
  const compact = useMediaQuery('(max-width: 767px)', false);

  if (compact) {
    return (
      <details className="ui-panel flex max-h-[min(52vh,22rem)] max-w-[12.5rem] flex-col overflow-hidden rounded-panel bg-surface/90 px-2 py-1.5 shadow-panel">
        <summary className="cursor-pointer shrink-0 list-none text-caption font-bold uppercase text-ink [&::-webkit-details-marker]:hidden">
          Legend
        </summary>
        <div className="mt-1.5 min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-hairline pt-1.5">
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