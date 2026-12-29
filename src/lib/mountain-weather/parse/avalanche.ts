import type {
  AvalancheCenterId,
  AvalancheDangerBand,
  AvalancheMapLayerFeature,
  AvalancheProblem,
  AvalancheProductBundle,
} from '@/lib/mountain-weather/avalanche-types';
import { plainAvalancheText } from '@/lib/mountain-weather/avalanche-plain-text';

const SKIP_PRODUCT_KEYS = new Set([
  'id',
  'danger',
  'forecast_avalanche_problems',
  'forecast_zone',
  'weather_data',
  'avalanche_center',
  'published_time',
  'expires_time',
  'bottom_line',
  'hazard_discussion',
  'weather_discussion',
  'announcement',
  'product_type',
  'author',
  'discussion',
  'advisory',
  'off_season',
  'media',
  'status',
  'created_at',
  'updated_at',
  'json_data',
  'warning',
]);

function asRecord(v: unknown): Record<string, unknown> | null {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
}

function stringOrNull(v: unknown): string | null {
  return typeof v === 'string' && v.trim() ? v.trim() : null;
}

function proseOrNull(v: unknown): string | null {
  return plainAvalancheText(typeof v === 'string' ? v : null);
}

function numberOrNull(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

export function parseAvalancheMapLayer(text: string, centerId: AvalancheCenterId): AvalancheMapLayerFeature[] {
  const doc = JSON.parse(text) as { features?: unknown[] };
  const out: AvalancheMapLayerFeature[] = [];
  for (const raw of doc.features ?? []) {
    const f = asRecord(raw);
    if (!f) continue;
    const p = asRecord(f.properties);
    if (!p) continue;
    const id = numberOrNull(f.id);
    if (id === null) continue;
    out.push({
      productId: id,
      zoneName: stringOrNull(p.name) ?? 'Unknown zone',
      centerId,
      centerName: stringOrNull(p.center) ?? centerId,
      offSeason: Boolean(p.off_season),
      travelAdvice: proseOrNull(p.travel_advice),
      dangerLabel: stringOrNull(p.danger),
      dangerLevel: numberOrNull(p.danger_level),
      link: stringOrNull(p.link),
      startDate: stringOrNull(p.start_date),
      endDate: stringOrNull(p.end_date),
      state: stringOrNull(p.state),
    });
  }
  return out;
}

const DANGER_NAMES = ['No rating', 'Low', 'Moderate', 'Considerable', 'High', 'Extreme'];
const DANGER_ELEVATIONS = ['upper', 'middle', 'lower'] as const;

/**
 * Each entry is one day, and `upper` / `middle` / `lower` are that day's danger ratings (1 to 5) by elevation,
 * not elevations in feet. One band per rated elevation, highest ground first.
 */
function parseDangerBands(raw: unknown): AvalancheDangerBand[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((entry) => {
    const e = asRecord(entry);
    if (!e) return [];
    return DANGER_ELEVATIONS.flatMap((elevation) => {
      const level = numberOrNull(e[elevation]);
      if (level === null || level >= DANGER_NAMES.length) return [];
      return [{
        name: `${elevation[0].toUpperCase()}${elevation.slice(1)} elevations`,
        danger: DANGER_NAMES[level] ?? 'No rating',
        dangerLevel: level,
        color: null,
        validDay: stringOrNull(e.valid_day),
      }];
    });
  });
}

/** The worst rating for the day the bulletin was issued for. Tomorrow's outlook does not count as danger now. */
function worstCurrentBand(bands: AvalancheDangerBand[]): AvalancheDangerBand | null {
  return bands
    .filter((band) => band.validDay !== 'tomorrow' && (band.dangerLevel ?? 0) > 0)
    .reduce<AvalancheDangerBand | null>((worst, band) => ((band.dangerLevel ?? 0) > (worst?.dangerLevel ?? 0) ? band : worst), null);
}

function parseProblems(raw: unknown): AvalancheProblem[] {
  if (!Array.isArray(raw)) return [];
  const out: AvalancheProblem[] = [];
  for (const entry of raw) {
    const e = asRecord(entry);
    if (!e) continue;
    const aspects: string[] = [];
    const elevations: string[] = [];
    const loc = e.location;
    if (Array.isArray(loc)) {
      for (const row of loc) {
        // Published as "north upper"; older products used { aspect, elevation }.
        if (typeof row === 'string') {
          const [aspect, elevation] = row.trim().split(/\s+/);
          if (aspect && !aspects.includes(aspect)) aspects.push(aspect);
          if (elevation && !elevations.includes(elevation)) elevations.push(elevation);
          continue;
        }
        const r = asRecord(row);
        if (!r) continue;
        const a = stringOrNull(r.aspect);
        const elev = stringOrNull(r.elevation);
        if (a) aspects.push(a);
        if (elev) elevations.push(elev);
      }
    }
    out.push({
      problemType: stringOrNull(e.problem_type) ?? stringOrNull(e.avalanche_problem),
      name: stringOrNull(e.name),
      likelihood: stringOrNull(e.likelihood),
      size: Array.isArray(e.size) ? [...new Set(e.size.map(String))].join(' to ') || null : stringOrNull(e.size),
      comment: proseOrNull(e.comment),
      aspects,
      elevations,
      roseData: e.roseData ?? e.rose ?? null,
    });
  }
  return out;
}

export function parseAvalancheProduct(
  text: string,
  mapLayer: AvalancheMapLayerFeature,
): AvalancheProductBundle {
  const doc = JSON.parse(text) as Record<string, unknown>;
  const dangerBands = parseDangerBands(doc.danger);
  const worst = worstCurrentBand(dangerBands);
  const problems = parseProblems(doc.forecast_avalanche_problems);
  const bottomLine =
    proseOrNull(doc.bottom_line) ?? proseOrNull(doc.discussion) ?? proseOrNull(doc.advisory);
  const hazardDiscussion = proseOrNull(doc.hazard_discussion) ?? proseOrNull(doc.advisory);
  const hasIssuedProse = Boolean(bottomLine || hazardDiscussion);
  const hasRatedProduct = dangerBands.some((b) => typeof b.dangerLevel === 'number' && b.dangerLevel > 0);
  const offSeason = !hasIssuedProse && !hasRatedProduct && (Boolean(doc.off_season) || mapLayer.offSeason);
  const extraTopLevel: { key: string; value: unknown }[] = [];
  for (const [key, value] of Object.entries(doc)) {
    if (SKIP_PRODUCT_KEYS.has(key)) continue;
    if (value === null || value === undefined) continue;
    extraTopLevel.push({ key, value });
  }
  const publishedTime = stringOrNull(doc.published_time);
  const expiresTime = stringOrNull(doc.expires_time);
  const lastKnownIssued =
    publishedTime ?? (offSeason ? mapLayer.endDate ?? mapLayer.startDate : null);
  const warning = asRecord(doc.warning);
  const warningProduct =
    warning && warning.product !== null && warning.product !== undefined ? warning.product : null;

  return {
    centerId: mapLayer.centerId,
    productId: mapLayer.productId,
    bulletinId: numberOrNull(doc.id),
    zoneName: mapLayer.zoneName,
    productType: stringOrNull(doc.product_type),
    author: stringOrNull(doc.author),
    offSeason,
    publishedTime,
    expiresTime,
    lastKnownIssued,
    bottomLine,
    hazardDiscussion,
    discussion: hazardDiscussion,
    travelAdvice: mapLayer.travelAdvice,
    dangerLabel: worst?.danger ?? mapLayer.dangerLabel,
    dangerLevel: worst?.dangerLevel ?? mapLayer.dangerLevel,
    dangerBands,
    problems,
    weatherData: asRecord(doc.weather_data),
    observations: asRecord(doc.observations) ?? asRecord(doc.weather_observations),
    extraTopLevel,
    forecastZone: doc.forecast_zone ?? null,
    link: mapLayer.link,
    warningProduct,
    mapLayer,
  };
}