import type { NwsAlertSummary } from '@/lib/mountain-weather/map-types';
import type { WeatherHazard } from '@/types/weather';

const SEVERITY_RANK: Record<string, number> = { Extreme: 4, Severe: 3, Moderate: 2, Minor: 1 };

/** NWS hazards at a grid point, shaped for the shared alerts-strip copy helper. */
export function placeHazardsForAlertsStrip(hazards: WeatherHazard[]): Pick<NwsAlertSummary, 'event' | 'areaDesc'>[] {
  return hazards.map((hazard) => ({
    event: hazard.event,
    areaDesc: hazard.areaDesc?.trim() || null,
  }));
}

export function sortHazardsBySeverity(hazards: WeatherHazard[]): WeatherHazard[] {
  return [...hazards].sort(
    (a, b) => (SEVERITY_RANK[b.severity ?? ''] ?? 0) - (SEVERITY_RANK[a.severity ?? ''] ?? 0),
  );
}

/** One line for a compact alert chip: sharpest event name plus how many other alerts apply. */
export function nwsAlertChipFromHazards(hazards: WeatherHazard[]): { event: string; more: number } | null {
  if (!hazards.length) return null;
  const sorted = sortHazardsBySeverity(hazards);
  const events = [...new Map(sorted.map((hazard) => [hazard.event, hazard])).keys()];
  return { event: events[0], more: events.length - 1 };
}