import type { StationWhere } from './station-kinds';

/** Which list an Alerts page shows: all alerts, or land or water (each side also shows Both). */
export type AlertsView = 'all' | 'land' | 'water';

export function parseAlertsView(value: string | string[] | undefined): AlertsView {
  const first = Array.isArray(value) ? value[0] : value;
  if (first === 'water') return 'water';
  if (first === 'land') return 'land';
  return 'all';
}

const WATER = /marine|small craft|gale|^storm warning$|hurricane force wind|hazardous seas|coastal flood|rip current|beach hazards|lakeshore|special marine|freezing spray|low water|brisk wind|tsunami|storm surge/i;
const BOTH = /flood|hurricane|tropical storm|dense fog|high wind|wind advisory/i;

/**
 * Where an NWS alert applies, from its event name alone. Marine and shore events are Water; floods, tropical storms,
 * dense fog and high wind matter on both sides; everything else (winter storms, wind chill, heat, fire) is Land.
 * A tag for the filter, not a statement about the alert's area.
 */
export function alertWhere(event: string): StationWhere {
  if (WATER.test(event)) return 'Water';
  if (BOTH.test(event)) return 'Both';
  return 'Land';
}

export function alertShownIn(where: StationWhere, view: AlertsView): boolean {
  if (view === 'all') return true;
  if (where === 'Both') return true;
  return view === 'land' ? where === 'Land' : where === 'Water';
}
