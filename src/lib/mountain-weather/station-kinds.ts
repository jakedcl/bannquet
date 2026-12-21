import type { StationSource, StationTag } from './stations';

/** Sources that only report snow on the ground (snow stations): NOHRSC, CoCoRaHS, NRCS SCAN and the Mansfield stake. */
const SNOW_SOURCES: StationSource[] = ['NOHRSC', 'COCORAHS', 'NRCS', 'NWS_HYD'];

/** Land, Water or Both: which side of the site a station matters to. A tag, not a split; a station shows under every side it carries. */
export type StationWhere = 'Land' | 'Water' | 'Both';

/**
 * The "Kind" a station shows in the Stations table. Same words as the station's tag today, with one change: observers are
 * their own kind (a person reporting once a day), since they behave differently from instruments, and snow-depth-only
 * stations are Snow.
 */
export function stationKind(row: { tag: StationTag; observer?: boolean; source?: StationSource }): string {
  if (row.source && SNOW_SOURCES.includes(row.source)) return 'Snow';
  return row.observer ? 'Observer' : row.tag;
}

/** Green outline pill: `Station · Summit` (uppercased by `.tag` styles). */
export function stationTypeBadgeLabel(tag: StationTag): string {
  return `Station · ${tag}`;
}

/**
 * Where a weather station applies. Airports sit beside lakes, bays and coasts and anglers read them too, so they carry Both;
 * every other weather station here is on the land side. River and tide gauges will carry Water when they join the table.
 */
export function stationWhere(row: { tag: StationTag }): StationWhere {
  return row.tag === 'Airport' ? 'Both' : 'Land';
}
