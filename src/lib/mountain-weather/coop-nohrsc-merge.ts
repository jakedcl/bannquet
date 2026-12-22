/** Co-op observer ids that also appear as NOHRSC snow-table stations (same volunteer, two NOAA feeds). */
export const COOP_NOHRSC_COOP_IDS: readonly string[] = [
  'LPLN6',
  'PERV1',
  'RGNM1',
  'INDN6',
  'RANM1',
  'LUNV1',
  'SLNV1',
  'PPSM1',
  'NUMN3',
  'BRAM1',
  'RKWM1',
  'BRLN3',
] as const;

/** Use the observer's station ID for either feed of a confirmed pair. */
export function canonicalStationId(stationId: string): string {
  return isCoopNohrscMergedNohrscStationId(stationId) ? mergedCoopStationId(stationId) : stationId;
}

const BY_COOP = new Set(COOP_NOHRSC_COOP_IDS);

export function isCoopNohrscMergedCoopId(coopId: string): boolean {
  return BY_COOP.has(coopId.toUpperCase());
}

export function isCoopNohrscMergedNohrscStationId(stationId: string): boolean {
  return BY_COOP.has(stationId.toUpperCase());
}

export function mergedCoopStationId(coopId: string): string {
  return `COOP-${coopId.toUpperCase()}`;
}