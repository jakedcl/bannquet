import { MapSpotLink } from '@/components/map/MapSpotLink';
import { Card } from '@/components/hub/Card';
import { WindArrow } from '@/components/mountain-weather/kit';
import { gridElevationNote } from '@/lib/mountain-weather/format-display';
import { PlaceSunTimes } from '@/components/place/PlaceSunBar';
import type { BaselineForecast } from '@/lib/mountain-weather/baseline-forecast';
import type { MountainPlace } from '@/lib/mountain-weather/places';
import type { SourceResult } from '@/lib/mountain-weather/source-types';
import type { PlaceSkyData } from '@/lib/mountain-weather/sky-types';

function timeEt(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleString('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit' });
}

/** NWS grid “right now” summary for the mountain hero stack (forecast, not measured). */
export function MountainPlaceForecastCard({
  place,
  baseline,
  sky,
  sunMoreHref,
}: {
  place: MountainPlace;
  baseline: SourceResult<BaselineForecast>;
  sky?: PlaceSkyData | null;
  sunMoreHref?: string | null;
}) {
  const now = baseline.data;
  const temp = now?.temperature != null ? Math.round(now.temperature) : null;
  const at = timeEt(now?.timestamp);
  const elevationNote = gridElevationNote(now?.gridExtras?.elevationFt, place.elevationFt, place.isBase);

  return (
    <Card title="Forecast for right now" icon="forecast">
      {now ? (
        <>
          <div className="flex items-center gap-4">
            <p className="text-display font-bold tabular-nums">{temp !== null ? `${temp}°` : '—'}</p>
            <div className="min-w-0 text-meta">
              {now.feelsLike != null ? <p>Feels like {Math.round(now.feelsLike)}° (NWS apparent temperature)</p> : null}
              <p className="flex items-center gap-1">
                <WindArrow from={now.windDirection} className="h-3.5 w-3.5" />
                {[now.windDirection, now.windSpeed].filter(Boolean).join(' ') || 'Wind —'}
                {now.windGust != null ? ` · gusts to ${Math.round(now.windGust)} mph` : ''}
              </p>
              {now.conditions[0] || sky ? (
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                  {now.conditions[0] ? <p className="font-bold">{now.conditions[0]}</p> : <span />}
                  <PlaceSunTimes sky={sky} moreHref={sunMoreHref} className="sm:text-meta" />
                </div>
              ) : null}
              {temp !== null && temp <= 32 ? <p className="font-bold">Below freezing</p> : null}
            </div>
          </div>
          <p className="mt-3 text-caption text-ink-2">
            Forecast{at ? ` for ${at}` : ''}, not a live reading. Live readings are on the Now tab.
            {elevationNote ? ` ${elevationNote}` : ''}
          </p>
        </>
      ) : (
        <p className="text-sm text-ink-2">
          The NWS forecast did not load. The tabs below still show what did.
        </p>
      )}
      <p className="mt-3 text-sm">
        <MapSpotLink map="weather" lat={place.lat} lng={place.lng} label={place.name} zoom={11} className="font-bold underline" />
      </p>
    </Card>
  );
}