import { snowInchesText } from '@/lib/mountain-weather/snow-amount-text';
import { observationAgeLine } from '@/lib/mountain-weather/observation-age';
import { additionalSnowMetrics, unifiedStationIcon, type UnifiedPlaceStation } from '@/lib/mountain-weather/place-unified-stations';
import {
  observerPlaceCardReadings,
  stationCardHero,
  stationCardInlineReadings,
  type StationCardReading,
} from '@/lib/mountain-weather/station-smart-card';
import type { StationCardKind } from '@/lib/mountain-weather/station-kind';
import { stationSourceLink } from '@/lib/mountain-weather/station-links';

export type StationCardView = {
  /** The one big number, and what it is when the unit does not say ("snow depth"). */
  value: string;
  label: string | null;
  /** Wind, in words, beside a temperature. */
  wind: string | null;
  /** Snow on the ground, shown as big as the main number when that number is something else. */
  snowDepth: string | null;
  metrics: StationCardReading[];
  /** When and by whom the card's readings were made. */
  observedAt: string | null;
  ageMinutes: number | null;
  stale: boolean;
  source: string;
  /** A saved reading shown because the station is not answering. */
  notCurrent: boolean;
  /** A snow depth that came from another source and time than the rest of the card. */
  otherDepth: { value: string; observedAt: string } | null;
};

const SNOW_DEPTH_LABEL = /^snow (depth|on the ground)$/i;

const STATE_SUFFIX = /,\s*[A-Z]{2}$/;

/** "MORIAH 1.9 ESE, NY" -> "Moriah (1.9 mi ESE)"; "VERGENNES" -> "Vergennes"; names already in mixed case stay. */
export function stationDisplayName(name: string): string {
  if (/[a-z]/.test(name) || !/\b[A-Z]{4,}\b/.test(name)) return name;
  const bare = name.trim().replace(STATE_SUFFIX, '');
  const at = bare.match(/^(.+?)\s+(\d*\.?\d+)\s+([NESW]{1,3})$/);
  const words = (at ? at[1] : bare).toLowerCase().replace(/(^|[\s\-/(.])([a-z])/g, (_, before, c) => before + c.toUpperCase());
  return at ? `${words} (${Number(at[2])} mi ${at[3]})` : words;
}

/** "10.4 mi · +988 ft": how far away, and how much higher or lower than the place. */
export function stationWhere({ link, snow }: Pick<UnifiedPlaceStation, 'link' | 'snow'>): string {
  const distance = link?.distanceMi ?? snow?.distanceMi;
  if (distance === undefined) return '';
  const mi = distance < 0.1 ? '0 mi' : `${Number(distance.toFixed(1))} mi`;
  const lowerBy = link?.stationLowerByFt ?? null;
  const diff = link ? (lowerBy === null ? null : -lowerBy) : (snow?.elevationDiffFt ?? null);
  return diff === null || Math.abs(diff) < 100 ? mi : `${mi} · ${diff > 0 ? '+' : '-'}${Math.round(Math.abs(diff)).toLocaleString('en-US')} ft`;
}

/** What kind of report a card is, and whether its own weather readings can be called live at all. */
export function stationCardKind(row: UnifiedPlaceStation, view: StationCardView): { kind: StationCardKind; canBeLive: boolean } {
  const kind = unifiedStationIcon(row);
  return { kind, canBeLive: kind === 'station' && row.reading !== undefined && stationCardHero(row.reading).kind === 'weather' && !view.stale && !view.notCurrent };
}

/** What a station's small card shows, or null when it has nothing to show (it is then a text link). */
export function stationCardView({ link, snow, reading, isObserver }: UnifiedPlaceStation): StationCardView | null {
  const fallback = reading?.snowDepthFallback;
  // The borrowed snow depth has its own time, so it never sits under the station's own age.
  const own = reading && fallback ? { ...reading, snowDepthIn: null } : reading;
  const fallbackDepth = fallback && reading?.snowDepthIn != null ? { value: snowInchesText(reading.snowDepthIn), observedAt: fallback.observedAt } : null;
  const source = isObserver
    ? 'Observer'
    : link
      ? stationSourceLink({ source: link.station.source, stationId: link.station.id, state: link.station.state }).label
      : (snow?.operator ?? '');

  if (own) {
    const hero = stationCardHero(own);
    const weather = hero.kind === 'weather' ? hero : null;
    const readings = isObserver ? observerPlaceCardReadings(own) : stationCardInlineReadings(own);
    const primary = weather ? null : isObserver ? (readings[0] ?? null) : hero.kind === 'readings' ? hero.primary : null;
    if (weather || primary) {
      const metrics = readings.filter((r) => r.label !== primary?.label);
      if (snow && !own.fromStore && !fallback) {
        const shown = primary ? [primary, ...metrics] : metrics;
        // Two reports of one snow depth would read as two depths.
        metrics.push(...additionalSnowMetrics(snow, shown, own.snowDepthIn != null).filter(
            // "Precip 0.00 in" and "Precipitation 0.00 in" are the same report twice.
            (m) => !(m.label === 'Precipitation' && shown.some((s) => /precip/i.test(s.label) && s.value === m.value)),
          ));
      }
      const windText =
        weather?.wind != null ? `${weather.wind} mph${weather.gust != null && weather.gust > weather.wind ? `, gust ${weather.gust}` : ''}` : null;
      return {
        value: weather ? (weather.temp != null ? `${weather.temp}°F` : windText!) : primary!.value,
        label: weather ? (weather.temp != null ? null : 'Wind') : primary!.label,
        wind: weather?.temp != null ? windText : null,
        snowDepth: metrics.find((m) => SNOW_DEPTH_LABEL.test(m.label))?.value ?? null,
        metrics: metrics.filter((m) => !SNOW_DEPTH_LABEL.test(m.label)),
        observedAt: own.observedAt ?? null,
        ageMinutes: own.ageMinutes,
        stale: observationAgeLine(own).stale || own.stale,
        source,
        notCurrent: Boolean(own.fromStore),
        otherDepth: fallbackDepth,
      };
    }
  }
  if (fallback && fallbackDepth) {
    return {
      value: fallbackDepth.value, label: 'Snow depth', wind: null, snowDepth: null, metrics: [], observedAt: fallback.observedAt, ageMinutes: null,
      stale: fallback.stale, source: 'NOHRSC', notCurrent: false, otherDepth: null,
    };
  }
  if (snow && snow.fields.length > 0) {
    const [first, ...rest] = snow.fields;
    return {
      value: first.value, label: first.label, wind: null, snowDepth: null, metrics: rest.map(({ label, value }) => ({ label, value })),
      observedAt: snow.observedAt, ageMinutes: snow.ageMinutes, stale: snow.stale, source: snow.operator, notCurrent: false, otherDepth: null,
    };
  }
  return null;
}
