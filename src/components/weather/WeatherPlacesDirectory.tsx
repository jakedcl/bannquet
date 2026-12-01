import Link from 'next/link';
import { ChevronIcon } from '@/components/hub/Icons';
import { Card } from '@/components/hub/Card';
import { ListGroup, ListRow } from '@/components/hub/ListRow';
import { formatPlaceTemp, formatPlaceWind } from '@/lib/mountain-weather/hub-glance';
import type { StatePlacesDirectory } from '@/lib/weather-hub';

function ConditionsTrailing({ tempF, wind }: { tempF: number | null; wind: string | null }) {
  return (
    <span className="flex shrink-0 flex-col items-end gap-0.5 text-meta tabular-nums text-ink">
      <span className="font-bold">{formatPlaceTemp(tempF)}</span>
      <span className="text-caption text-ink-2">{formatPlaceWind(wind)}</span>
    </span>
  );
}

/** All mountain places by state and section with grid “now” temp and wind. */
export function WeatherPlacesDirectory({ states }: { states: StatePlacesDirectory[] }) {
  return (
    <div className="space-y-4">
      {states.map((state) => {
        const placeCount = state.sections.reduce((n, section) => n + section.places.length, 0);
        return (
          <Card
            key={state.stateCode}
            title={state.stateName}
            action={(
              <Link href={state.stateHref} className="-my-2 inline-flex min-h-11 items-center gap-1 no-underline">
                State page <ChevronIcon className="h-2.5 w-1.5" />
              </Link>
            )}
            padded={false}
          >
            <p className="border-b border-hairline bg-surface-cream px-3.5 py-2 text-caption text-ink-2">
              {placeCount} places in {state.sections.length} sections · NWS grid forecast, current values
            </p>
            {state.sections.map((section) => (
              <section key={section.sectionId} className="min-w-0 border-b border-hairline last:border-b-0">
                <h2>
                  <Link
                    href={section.href}
                    className="ui-row-press flex min-h-11 items-center gap-2 border-b border-hairline bg-surface-cream px-3.5 py-2 font-heading text-caption font-bold uppercase tracking-label no-underline"
                  >
                    <span className="min-w-0 flex-1">{section.title}</span>
                    <ChevronIcon className="h-3 w-2 shrink-0 text-brown-light" />
                  </Link>
                </h2>
                <ListGroup bare aria-label={`${section.title} places`}>
                  {section.places.map((place) => (
                    <ListRow
                      key={place.href}
                      href={place.href}
                      title={place.title}
                      trailing={<ConditionsTrailing tempF={place.tempF} wind={place.wind} />}
                    />
                  ))}
                </ListGroup>
              </section>
            ))}
          </Card>
        );
      })}
    </div>
  );
}