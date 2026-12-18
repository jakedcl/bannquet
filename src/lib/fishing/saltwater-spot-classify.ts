import type { FishingGisKind, FishingGisProperties } from '@/lib/fishing/fishing-gis-types';
import type { NhdSalinityResult } from '@/lib/fishing/nhd-water-salinity';

/** Must match loader `sourceNote` strings exactly. */
export const SALTWATER_GIS_SOURCE_NOTES = {
  njSalt: 'NJDEP saltwater fishing access, edition Feb 2022',
  njPublic: 'NJDEP public shoreline access',
  njCloseToHome: 'NJDEP Great Fishing Close to Home',
  ctLaunch: 'CT DEEP boat launches (trailered and cartop combined)',
  ctCoastal: 'CT DEEP coastal public access sites',
  meLaunch: 'Maine GeoLibrary public boat launches',
  meCoastal: 'Maine coastal public access sites approved for online sharing (Apr 2026)',
  maOfba: 'MassWildlife Office of Fishing & Boating Access (layer dated May 2026)',
  riAccess: 'RI DEM fishing access (Outdoor Recreation Map v4)',
  riCrmc: 'RI DEM CRMC shoreline access (same map)',
} as const;

export type SalinityClass = 'saltwater' | 'freshwater';

export type SalinityClassification = {
  class: SalinityClass;
  /** How the decision was made — for tests, PR notes, and uncertain-spot logs. */
  method: 'dedicated_layer' | 'source_field' | 'freshwater_program_layer' | 'nhd' | 'nhd_default';
  reason: string;
};

export type SalinityClassificationOutcome =
  | ({ ok: true } & SalinityClassification)
  | { ok: false; reason: string };

const SALTWATER_MAP_ONLY_KINDS = new Set<FishingGisKind>([
  'tide_station',
  'fish_consumption_advisory',
  'ocean_fishing_area',
  'artificial_reef',
]);

const ACCESS_KINDS = new Set<FishingGisKind>(['boat_launch', 'fishing_pier', 'fishing_access']);

const NHD_PER_SPOT_NOTES = new Set<string>([
  SALTWATER_GIS_SOURCE_NOTES.njPublic,
  SALTWATER_GIS_SOURCE_NOTES.njCloseToHome,
  SALTWATER_GIS_SOURCE_NOTES.ctLaunch,
]);

export type NhdSalinityMemory = Map<string, NhdSalinityResult>;

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function tideComboFromDetail(detail: string | undefined): string {
  const match = detail?.match(/\bTide:\s*([^·]+)/i);
  return match?.[1]?.trim() ?? '';
}

function meTideComboClass(raw: string): SalinityClassification | null {
  const v = raw.toLowerCase();
  if (!v) return null;
  if (v.includes('fresh')) {
    return { class: 'freshwater', method: 'source_field', reason: `Maine TIDE_COMBO: ${raw}` };
  }
  if (v.includes('all-tide') || v.includes('part-tide') || v.includes('all tide') || v.includes('part tide')) {
    return { class: 'saltwater', method: 'source_field', reason: `Maine TIDE_COMBO: ${raw}` };
  }
  return null;
}

function maCoastalAccessClass(raw: string): SalinityClassification | null {
  const v = raw.toLowerCase();
  if (v === 'yes') {
    return { class: 'saltwater', method: 'source_field', reason: 'MassWildlife COASTAL_ACCESS: Yes' };
  }
  if (v === 'no') {
    return { class: 'freshwater', method: 'source_field', reason: 'MassWildlife COASTAL_ACCESS: No' };
  }
  return null;
}

function riWaterTypeClass(raw: string): SalinityClassification | null {
  const v = raw.toLowerCase();
  if (!v) return null;
  if (v.includes('fresh')) {
    return { class: 'freshwater', method: 'source_field', reason: `RI DEM Wat_Ttp: ${raw}` };
  }
  if (v.includes('salt') || v.includes('brackish') || v.includes('marine') || v.includes('tidal')) {
    return { class: 'saltwater', method: 'source_field', reason: `RI DEM Wat_Ttp: ${raw}` };
  }
  return null;
}

function riWaterTypeFromDetail(detail: string | undefined): string {
  const match = detail?.match(/^([^·]+?)\s+water\b/i);
  return match?.[1]?.trim() ?? '';
}

function sourceWaterType(props: FishingGisProperties): string {
  return text(props.sourceWaterType) || tideComboFromDetail(props.detail) || riWaterTypeFromDetail(props.detail);
}

function classifyFromSourceFields(
  kind: FishingGisKind,
  props: FishingGisProperties,
): SalinityClassification | 'map_only' | 'not_saltwater_layer' | null {
  const note = text(props.sourceNote);

  if (SALTWATER_MAP_ONLY_KINDS.has(kind)) return 'map_only';

  if (kind === 'coastal_access') {
    return { class: 'saltwater', method: 'dedicated_layer', reason: `Dedicated coastal access layer (${note || kind})` };
  }

  if (!ACCESS_KINDS.has(kind)) return 'not_saltwater_layer';

  if (
    note === SALTWATER_GIS_SOURCE_NOTES.njSalt
    || note === SALTWATER_GIS_SOURCE_NOTES.ctCoastal
    || note === SALTWATER_GIS_SOURCE_NOTES.meCoastal
    || note === SALTWATER_GIS_SOURCE_NOTES.riCrmc
  ) {
    return { class: 'saltwater', method: 'dedicated_layer', reason: `Dedicated saltwater/coastal layer: ${note}` };
  }

  if (note === SALTWATER_GIS_SOURCE_NOTES.meLaunch) {
    const fromTide = meTideComboClass(sourceWaterType(props));
    if (fromTide) return fromTide;
    return null;
  }

  if (note === SALTWATER_GIS_SOURCE_NOTES.maOfba) {
    const fromCoastal = maCoastalAccessClass(text(props.sourceWaterType));
    if (fromCoastal) return fromCoastal;
    if (props.detail?.includes('Coastal')) {
      return { class: 'saltwater', method: 'source_field', reason: 'MassWildlife COASTAL_ACCESS: Yes (detail)' };
    }
    if (props.detail && !props.detail.includes('Coastal')) {
      return { class: 'freshwater', method: 'source_field', reason: 'MassWildlife COASTAL_ACCESS: No (detail)' };
    }
    return null;
  }

  if (note === SALTWATER_GIS_SOURCE_NOTES.riAccess) {
    const fromWat = riWaterTypeClass(sourceWaterType(props));
    if (fromWat) return fromWat;
    return null;
  }

  if (NHD_PER_SPOT_NOTES.has(note)) {
    return null;
  }

  return null;
}

function classifyWithNhd(
  note: string,
  nhd: NhdSalinityResult,
): SalinityClassification | SalinityClassificationOutcome {
  if (note === SALTWATER_GIS_SOURCE_NOTES.njPublic) {
    if (nhd.salinity === 'freshwater') {
      return { class: 'freshwater', method: 'nhd', reason: nhd.reason ?? 'USGS NHD freshwater within 200 m' };
    }
    if (nhd.salinity === 'saltwater') {
      return { class: 'saltwater', method: 'nhd', reason: nhd.reason ?? 'USGS NHD salt water within 200 m' };
    }
    return {
      class: 'saltwater',
      method: 'nhd_default',
      reason: `NJDEP public shoreline access; NHD inconclusive (${nhd.reason ?? 'unknown'}) — kept as shoreline`,
    };
  }

  if (note === SALTWATER_GIS_SOURCE_NOTES.njCloseToHome || note === SALTWATER_GIS_SOURCE_NOTES.ctLaunch) {
    if (nhd.salinity === 'saltwater') {
      return { class: 'saltwater', method: 'nhd', reason: nhd.reason ?? 'USGS NHD salt water within 200 m' };
    }
    if (nhd.salinity === 'freshwater') {
      return { class: 'freshwater', method: 'nhd', reason: nhd.reason ?? 'USGS NHD freshwater within 200 m' };
    }
    return {
      class: 'freshwater',
      method: 'freshwater_program_layer',
      reason: `Freshwater program default (${nhd.reason ?? 'NHD inconclusive'})`,
    };
  }

  if (nhd.salinity === 'saltwater') {
    return { class: 'saltwater', method: 'nhd', reason: nhd.reason ?? 'USGS NHD' };
  }
  if (nhd.salinity === 'freshwater') {
    return { class: 'freshwater', method: 'nhd', reason: nhd.reason ?? 'USGS NHD' };
  }

  if (note === SALTWATER_GIS_SOURCE_NOTES.meLaunch || note === SALTWATER_GIS_SOURCE_NOTES.riAccess) {
    return {
      class: 'freshwater',
      method: 'nhd_default',
      reason: `Inland program default (${nhd.reason ?? 'NHD inconclusive'})`,
    };
  }

  if (note === SALTWATER_GIS_SOURCE_NOTES.maOfba) {
    return {
      class: 'freshwater',
      method: 'nhd_default',
      reason: `OFBA non-coastal default (${nhd.reason ?? 'NHD inconclusive'})`,
    };
  }

  return { ok: false, reason: nhd.reason ?? 'USGS NHD could not classify salinity' };
}

/** True when this access feature needs an NHD read during saltwater GIS filtering. */
export function accessSpotNeedsNhd(kind: FishingGisKind, props: FishingGisProperties): boolean {
  if (!ACCESS_KINDS.has(kind)) return false;
  const fromFields = classifyFromSourceFields(kind, props);
  if (fromFields && fromFields !== 'map_only' && fromFields !== 'not_saltwater_layer') {
    return false;
  }
  const note = text(props.sourceNote);
  if (NHD_PER_SPOT_NOTES.has(note)) return true;
  if (note === SALTWATER_GIS_SOURCE_NOTES.meLaunch) return true;
  if (note === SALTWATER_GIS_SOURCE_NOTES.maOfba) return true;
  if (note === SALTWATER_GIS_SOURCE_NOTES.riAccess) return true;
  if (note === '') return true;
  return false;
}

/**
 * Whether a GIS feature belongs on saltwater maps and boards.
 * Map-only kinds (reefs, advisories, …) return true without a salinity class.
 */
export async function saltwaterGisFeatureIncluded(
  kind: FishingGisKind,
  props: FishingGisProperties,
  lat: number,
  lon: number,
  memory?: NhdSalinityMemory,
): Promise<boolean> {
  const decision = await classifySaltwaterGisSpot(kind, props, lat, lon, memory);
  if (decision === 'map_only') return true;
  if (decision === 'not_saltwater_layer') return false;
  if (isUncertainSalinity(decision)) return false;
  return decision.class === 'saltwater';
}

export async function classifySaltwaterGisSpot(
  kind: FishingGisKind,
  props: FishingGisProperties,
  lat: number,
  lon: number,
  memory?: NhdSalinityMemory,
  /** Test hook: skip live NHD and use this result. */
  nhdOverride?: NhdSalinityResult,
): Promise<SalinityClassification | 'map_only' | 'not_saltwater_layer' | SalinityClassificationOutcome> {
  const fromFields = classifyFromSourceFields(kind, props);
  if (fromFields === 'map_only' || fromFields === 'not_saltwater_layer') return fromFields;
  if (fromFields) return fromFields;

  if (!ACCESS_KINDS.has(kind)) return 'not_saltwater_layer';

  const note = text(props.sourceNote);
  if (accessSpotNeedsNhd(kind, props) || note === '') {
    const resolved =
      nhdOverride
      ?? (await (await import('@/lib/fishing/nhd-water-salinity')).nhdSalinityNearPoint(lat, lon, memory));
    return classifyWithNhd(note, resolved);
  }

  const tide = sourceWaterType(props);
  const fromTide = meTideComboClass(tide);
  if (fromTide) return fromTide;

  return { ok: false, reason: `No salinity rule for ${note || props.source} ${kind}` };
}

/** Spots that fail classification are excluded from saltwater and listed for review. */
export function isUncertainSalinity(
  outcome: Awaited<ReturnType<typeof classifySaltwaterGisSpot>>,
): outcome is SalinityClassificationOutcome & { ok: false } {
  return typeof outcome === 'object' && outcome !== null && 'ok' in outcome && outcome.ok === false;
}