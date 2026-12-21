import { CollapsibleSection } from '@/components/mountain-weather/CollapsibleSection';
import { ConditionIcon } from '@/components/icons/ConditionIcon';
import type { ForecastSnippet } from '@/types/weather';

/** NWS 12-hour period narratives below the matrix. */
export function ForecastWrittenSevenDay({ periods }: { periods: ForecastSnippet[] }) {
  if (periods.length === 0) return null;
  return (
    <CollapsibleSection title="Written 7-day forecast" subtitle="Full NWS text by period" defaultOpen={false}>
      <ul className="ui-list text-sm">
        {periods.map((p) => (
          <li key={`${p.name}-${p.startTime}`} className="border-b border-hairline py-2.5 last:border-b-0">
            <p className="flex items-baseline justify-between gap-3">
              <span className="font-heading text-meta font-bold uppercase">{p.name}</span>
              <span className="font-bold tabular-nums">{p.temperature}°</span>
            </p>
            {p.shortForecast ? (
              <p className="mt-1 flex items-center gap-2 text-meta">
                <ConditionIcon text={p.shortForecast} isDaytime={p.isDaytime} className="h-5 w-5 shrink-0 text-brand" />
                {p.shortForecast}
              </p>
            ) : null}
            {p.detailedForecast ? (
              <p className="mt-1 text-caption text-ink-2 whitespace-pre-line">{p.detailedForecast}</p>
            ) : null}
          </li>
        ))}
      </ul>
    </CollapsibleSection>
  );
}