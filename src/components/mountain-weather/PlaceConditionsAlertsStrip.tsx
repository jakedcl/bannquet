import Link from 'next/link';
import { alertsStripMiddleCopy } from '@/lib/conditions/alerts-strip-summary';
import { alertFocusHref } from '@/lib/conditions/alert-focus';
import { placeHazardsForAlertsStrip } from '@/lib/mountain-weather/place-nws-hazards';
import type { WeatherHazard } from '@/types/weather';

/** Compact strip for active NWS alerts at this place only (not the regional hub list). */
export function PlaceConditionsAlertsStrip({ hazards }: { hazards: WeatherHazard[] }) {
  if (hazards.length === 0) return null;

  const nwsSevere = hazards.some(
    (hazard) =>
      /warning/i.test(hazard.event) || hazard.severity === 'Severe' || hazard.severity === 'Extreme',
  );
  const copy = alertsStripMiddleCopy(placeHazardsForAlertsStrip(hazards));
  const countLabel = `${hazards.length} active alert${hazards.length === 1 ? '' : 's'}`;

  return (
    <Link
      href={alertFocusHref(hazards.map((hazard) => hazard.id))}
      aria-live="polite"
      className={`flex w-full min-h-10 items-center gap-2 rounded-panel border border-hairline px-3 py-2 text-sm no-underline sm:gap-3 ${
        nwsSevere ? 'bg-danger/5' : 'bg-warn-soft/40'
      }`}
    >
      <span className="flex shrink-0 items-center gap-1.5 font-heading text-xs font-bold uppercase tracking-wide text-danger">
        <span
          className={`h-2 w-2 shrink-0 rounded-full ${nwsSevere ? 'bg-danger' : 'bg-warn'}`}
          aria-hidden
        />
        {countLabel}
      </span>
      <span className="min-w-0 flex-1 truncate text-xs normal-case text-ink sm:hidden" title={copy.mobile}>
        {copy.mobile}
      </span>
      <span
        className="hidden min-w-0 flex-1 truncate text-xs normal-case text-ink sm:block lg:hidden"
        title={copy.desktopMd}
      >
        {copy.desktopMd}
      </span>
      <span
        className="hidden min-w-0 flex-1 truncate text-xs normal-case text-ink lg:block"
        title={copy.desktopLg}
      >
        {copy.desktopLg}
      </span>
      <span className="shrink-0 text-xs font-bold text-ink underline decoration-danger/40 underline-offset-2">
        {hazards.length === 1 ? 'View alert →' : 'View alerts →'}
      </span>
    </Link>
  );
}