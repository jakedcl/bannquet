import type { FishingGisKind, FishingGisProperties } from '@/lib/fishing/fishing-gis-types';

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
  method: 'dedicated_layer' | 'source_field' | 'freshwater_program_layer' | 'nhd';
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

function classifyBySourceNote(
  kind: FishingGisKind,
  props: FishingGisProperties,
): SalinityClassification | 'map_only' | 'not_saltwater_layer' | null {
  const note = text(props.sourceNote);

  if (SALTWATER_MAP_ONLY_KINDS.has(kind)) return 'map_only';

  if (kind === 'coastal_access') {
    return { class: 'saltwater', method: 'dedicated_layer', reason: `Dedicated coastal access layer (${note || kind})` };
  }

  if (!ACCESS_KINDS.has(kind)) return 'not_saltwater_layer';

  if (note === SALTWATER_GIS_SOURCE_NOTES.njSalt || note === SALTWATER_GIS_SOURCE_NOTES.ctCoastal || note === SALTWATER_GIS_SOURCE_NOTES.meCoastal || note === SALTWATER_GIS_SOURCE_NOTES.riCrmc) {
    return { class: 'saltwater', method: 'dedicated_layer', reason: `Dedicated saltwater/coastal layer: ${note}` };
  }

  if (note === SALTWATER_GIS_SOURCE_NOTES.njCloseToHome || note === SALTWATER_GIS_SOURCE_NOTES.ctLaunch) {
    return { class: 'freshwater', method: 'freshwater_program_layer', reason: `Freshwater-only state layer: ${note}` };
  }

  if (note === SALTWATER_GIS_SOURCE_NOTES.meLaunch) {
    const tide = sourceWaterType(props);
    const fromTide = meTideComboClass(tide);
    if (fromTide) return fromTide;
    return null;
  }

  if (note === SALTWATER_GIS_SOURCE_NOTES.maOfba) {
    const coastal = text(props.sourceWaterType);
    const fromCoastal = maCoastalAccessClass(coastal);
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
    const wat = sourceWaterType(props);
    const fromWat = riWaterTypeClass(wat);
    if (fromWat) return fromWat;
    return null;
  }

  if (note === SALTWATER_GIS_SOURCE_NOTES.njPublic) {
    return {
      class: 'saltwater',
      method: 'dedicated_layer',
      reason:
        'NJDEP public shoreline access (layer 7 shoreline inventory; freshwater lake ramps come from Great Fishing Close to Home)',
    };
  }

  return null;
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
): Promise<boolean> {
  const decision = await classifySaltwaterGisSpot(kind, props, lat, lon);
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
): Promise<SalinityClassification | 'map_only' | 'not_saltwater_layer' | SalinityClassificationOutcome> {
  const fromNote = classifyBySourceNote(kind, props);
  if (fromNote === 'map_only' || fromNote === 'not_saltwater_layer') return fromNote;
  if (fromNote) return fromNote;

  if (!ACCESS_KINDS.has(kind)) return 'not_saltwater_layer';

  const note = text(props.sourceNote);
  if (note === '') {
    const { nhdSalinityNearPoint } = await import('@/lib/fishing/nhd-water-salinity');
    const nhd = await nhdSalinityNearPoint(lat, lon);
    if (nhd.salinity === 'saltwater') {
      return { class: 'saltwater', method: 'nhd', reason: nhd.reason ?? 'USGS NHD' };
    }
    if (nhd.salinity === 'freshwater') {
      return { class: 'freshwater', method: 'nhd', reason: nhd.reason ?? 'USGS NHD' };
    }
    return { ok: false, reason: nhd.reason ?? 'USGS NHD could not classify salinity' };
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