import type { StationWhere } from './station-kinds';

/** Which list an Alerts page shows: everything, or the land or water side (each also shows alerts that are Both). */
export type AlertsView = 'all' | 'land' | 'water';

export function parseAlertsView(value: string | string[] | undefined): AlertsView {
  const first = Array.isArray(value) ? value[0] : value;
  return first === 'land' || first === 'water' ? first : 'all';
}

const WATER = /marine|small craft|gale|^storm warning$|hurricane force wind|hazardous seas|coastal flood|rip current|beach hazards|lakeshore|special marine|freezing spray|low water|brisk wind|tsunami|storm surge/i;
const BOTH = /flood|hurricane|tropical storm|dense fog|high wind/i;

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
  if (view === 'all' || where === 'Both') return true;
  return view === 'land' ? where === 'Land' : where === 'Water';
}
