import { cachedSourceRead, fetchSourceBody } from '@/lib/mountain-weather/fetch-source';
import { mapPool } from '@/lib/mountain-weather/load-pool';
import type { NwsAlertsBundle, NwsAlertSummary } from '@/lib/mountain-weather/map-types';
import type { SourceDef, SourceResult } from '@/lib/mountain-weather/source-types';
import { colorForAlertEvent } from '@/lib/mountain-weather/alert-map-colors';
import { isDrawableNwsZoneId, isNortheastAlertUgc, NWS_ALERT_LAND_STATES } from '@/lib/mountain-weather/nws-alert-zones';
import { polygonsFromGeometry, readNwsZoneGeometry } from '@/lib/mountain-weather/readers/nws-zone-geometry';

const ENRICH_POOL = 8;
const ZONE_GEOMETRY_POOL = 4;

export const NWS_ALERTS_ACTIVE_NE_DEF: SourceDef = {
  id: 'nws-alerts-active-ne',
  org: 'National Weather Service',
  kind: 'official',
  terms: 'reuse-ok',
  url: 'https://api.weather.gov/alerts/active',
  ttlSeconds: 300,
  expectedEveryHours: 1,
};

const STATES = [...NWS_ALERT_LAND_STATES];
/** Great Lakes marine (LOZ, LEZ) and Atlantic coastal (ANZ) alerts that state queries can miss. */
const EXTRA_ALERT_FEEDS = [
  'https://api.weather.gov/alerts/active?region=GL',
  'https://api.weather.gov/alerts/active?region=AT',
] as const;
type GeoFeature = {
  id?: string;
  geometry?: GeoJSON.Geometry | null;
  properties?: {
    id?: string;
    event?: string;
    severity?: string;
    headline?: string;
    ends?: string;
    onset?: string;
    effective?: string;
    expires?: string;
    areaDesc?: string;
    geocode?: { UGC?: string[]; SAME?: string[] };
  };
};

function featureInStates(feature: GeoFeature): boolean {
  const ugc = feature.properties?.geocode?.UGC ?? [];
  return ugc.some((code) => isNortheastAlertUgc(code));
}

function alertExpiryMs(summary: Pick<NwsAlertSummary, 'expires' | 'ends'>): number | null {
  const raw = summary.expires ?? summary.ends;
  if (!raw) return null;
  const ms = Date.parse(raw);
  return Number.isNaN(ms) ? null : ms;
}

/** Drop alerts whose published end time has passed (stale cache safety net). */
export function isNwsAlertActive(summary: Pick<NwsAlertSummary, 'expires' | 'ends'>, nowMs = Date.now()): boolean {
  const exp = alertExpiryMs(summary);
  return exp === null || exp > nowMs;
}

export function alertsFingerprint(alerts: Pick<NwsAlertSummary, 'id'>[]): string {
  return [...alerts].map((row) => row.id).sort().join('\n');
}

function summaryFromFeature(feature: GeoFeature): NwsAlertSummary {
  const props = feature.properties ?? {};
  return {
    id: props.id ?? feature.id ?? `${props.event ?? 'alert'}-${props.geocode?.SAME?.[0] ?? 'unknown'}`,
    event: props.event ?? 'Alert',
    severity: props.severity ?? null,
    headline: props.headline ?? null,
    ends: props.ends ?? props.expires ?? null,
    areaDesc: props.areaDesc ?? null,
    effective: props.effective ?? null,
    expires: props.expires ?? props.ends ?? null,
    onset: props.onset ?? null,
  };
}

function validLabel(summary: NwsAlertSummary): string {
  const from = summary.effective ?? summary.onset;
  const to = summary.expires ?? summary.ends;
  if (from && to) return `${from} – ${to}`;
  if (from) return `from ${from}`;
  if (to) return `until ${to}`;
  return 'Valid times not published';
}

function geometryIsDrawable(geometry: GeoJSON.Geometry | null | undefined): geometry is GeoJSON.Polygon | GeoJSON.MultiPolygon {
  return geometry?.type === 'Polygon' || geometry?.type === 'MultiPolygon';
}

async function geometryForFeature(
  feature: GeoFeature,
  failedZones: Set<string>,
): Promise<GeoJSON.Polygon | GeoJSON.MultiPolygon | GeoJSON.Point | null> {
  const geometry = feature.geometry ?? null;
  if (geometryIsDrawable(geometry)) return geometry;
  if (geometry?.type === 'Point') return geometry;

  const zones = [...new Set(feature.properties?.geocode?.UGC ?? [])].filter((z) => isDrawableNwsZoneId(z));
  if (zones.length === 0) return null;

  const zoneReads = await mapPool(zones, ZONE_GEOMETRY_POOL, (zoneId) => readNwsZoneGeometry(zoneId));
  const polygons: GeoJSON.Polygon[] = [];
  zoneReads.forEach((res, index) => {
    if (res.status === 'error') failedZones.add(zones[index]);
    else if (res.data) polygons.push(...polygonsFromGeometry(res.data));
  });
  if (polygons.length === 0) return null;
  if (polygons.length === 1) return polygons[0];
  return { type: 'MultiPolygon', coordinates: polygons.map((p) => p.coordinates) };
}

async function enrichFeatures(
  features: GeoFeature[],
  failedZones = new Set<string>(),
): Promise<GeoJSON.FeatureCollection> {
  const built = await mapPool(features, ENRICH_POOL, async (feature) => {
    const summary = summaryFromFeature(feature);
    const geometry = await geometryForFeature(feature, failedZones);
    if (!geometry) return null;
    const row: GeoJSON.Feature = {
      type: 'Feature',
      id: summary.id,
      properties: {
        ...summary,
        color: colorForAlertEvent(summary.event),
        validLabel: validLabel(summary),
      },
      geometry,
    };
    return row;
  });
  const out: GeoJSON.Feature[] = [];
  for (const row of built) {
    if (row) out.push(row);
  }
  return { type: 'FeatureCollection', features: out };
}

function legendFromFeatures(features: GeoJSON.Feature[]): Array<{ event: string; color: string }> {
  const seen = new Map<string, string>();
  for (const f of features) {
    const event = String(f.properties?.event ?? 'Alert');
  const color = String(f.properties?.color ?? colorForAlertEvent(event));
    if (!seen.has(event)) seen.set(event, color);
  }
  return [...seen.entries()].map(([event, color]) => ({ event, color }));
}

function parseSummaries(text: string): NwsAlertSummary[] {
  const body = JSON.parse(text) as { features?: GeoFeature[] };
  const alerts: NwsAlertSummary[] = [];
  const seen = new Set<string>();
  for (const feature of body.features ?? []) {
    if (!featureInStates(feature)) continue;
    const summary = summaryFromFeature(feature);
    if (seen.has(summary.id)) continue;
    seen.add(summary.id);
    alerts.push(summary);
  }
  return alerts;
}

function rawFeatures(text: string): GeoFeature[] {
  const body = JSON.parse(text) as { features?: GeoFeature[] };
  return (body.features ?? []).filter(featureInStates);
}

type MergedNortheastAlerts = {
  alerts: NwsAlertSummary[];
  raw: GeoFeature[];
};

/** One merge/dedupe pass shared by the alerts tab, hub strip, and search. */
export function mergeNortheastAlertFeeds(okParts: { text: string; issuedAt: string | null }[]): MergedNortheastAlerts {
  const mergedAlerts: NwsAlertSummary[] = [];
  const raw: GeoFeature[] = [];
  const seen = new Set<string>();
  for (const part of okParts) {
    for (const row of parseSummaries(part.text)) {
      if (seen.has(row.id)) continue;
      seen.add(row.id);
      mergedAlerts.push(row);
    }
    for (const feature of rawFeatures(part.text)) {
      const id = summaryFromFeature(feature).id;
      if (raw.some((f) => summaryFromFeature(f).id === id)) continue;
      raw.push(feature);
    }
  }
  return { alerts: mergedAlerts, raw };
}

async function fetchNortheastAlertFeeds(): Promise<
  | { ok: true; okParts: Extract<Awaited<ReturnType<typeof fetchSourceBody>>, { ok: true }>[]; issuedAt: string | null }
  | { ok: false; error: string }
> {
  const parts = await Promise.all([
    ...STATES.map((state) => fetchSourceBody(`https://api.weather.gov/alerts/active?area=${state}`)),
    ...EXTRA_ALERT_FEEDS.map((url) => fetchSourceBody(url)),
  ]);
  const okParts = parts.filter((p): p is Extract<typeof p, { ok: true }> => p.ok);
  if (okParts.length === 0) {
    const err = parts.find((p) => !p.ok);
    return { ok: false, error: err && !err.ok ? err.error : 'No alert feeds responded' };
  }
  let issuedAt: string | null = null;
  for (const part of okParts) {
    if (part.issuedAt && !issuedAt) issuedAt = part.issuedAt;
  }
  return { ok: true, okParts, issuedAt };
}

async function loadMergedNortheastAlerts(): Promise<SourceResult<MergedNortheastAlerts>> {
  const feeds = await fetchNortheastAlertFeeds();
  if (!feeds.ok) {
    return {
      status: 'error',
      data: null,
      issuedAt: null,
      validFrom: null,
      validTo: null,
      sourceUrl: NWS_ALERTS_ACTIVE_NE_DEF.url,
      error: feeds.error,
    };
  }
  const merged = mergeNortheastAlertFeeds(feeds.okParts);
  return {
    status: 'ok',
    data: merged,
    issuedAt: feeds.issuedAt,
    validFrom: null,
    validTo: null,
    sourceUrl: NWS_ALERTS_ACTIVE_NE_DEF.url,
  };
}

const readMergedCached = cachedSourceRead({
  cacheKey: [NWS_ALERTS_ACTIVE_NE_DEF.id, 'merged'],
  def: NWS_ALERTS_ACTIVE_NE_DEF,
  read: loadMergedNortheastAlerts,
});

type ActiveMerged = { alerts: NwsAlertSummary[]; raw: GeoFeature[] };

function activeMerged(merged: MergedNortheastAlerts, nowMs = Date.now()): ActiveMerged {
  const alerts = merged.alerts.filter((row) => isNwsAlertActive(row, nowMs));
  const keep = new Set(alerts.map((row) => row.id));
  const raw = merged.raw.filter((feature) => keep.has(summaryFromFeature(feature).id));
  return { alerts, raw };
}

type CachedAlertMapGeo = {
  fingerprint: string;
  mapGeoJson: GeoJSON.FeatureCollection;
  legend: NwsAlertsBundle['legend'];
};

async function loadCachedAlertMapGeo(): Promise<SourceResult<CachedAlertMapGeo>> {
  const mergedResult = await readMergedCached();
  if (mergedResult.status !== 'ok' || !mergedResult.data) {
    return {
      status: mergedResult.status,
      data: null,
      issuedAt: mergedResult.issuedAt,
      validFrom: mergedResult.validFrom,
      validTo: mergedResult.validTo,
      sourceUrl: mergedResult.sourceUrl,
      error: mergedResult.error,
    };
  }
  const { alerts, raw } = activeMerged(mergedResult.data);
  const fingerprint = alertsFingerprint(alerts);
  const failedZones = new Set<string>();
  const mapGeoJson = await enrichFeatures(raw, failedZones);
  if (failedZones.size > 0) {
    // Never cache a map with a hole in it: resolveAlertMapGeo tries the failed zones again.
    return {
      status: 'error',
      data: null,
      issuedAt: mergedResult.issuedAt,
      validFrom: null,
      validTo: null,
      sourceUrl: NWS_ALERTS_ACTIVE_NE_DEF.url,
      error: `Zone outlines missing: ${[...failedZones].join(', ')}`,
    };
  }
  const activeFeatures = mapGeoJson.features.filter((feature) => {
    const props = feature.properties as NwsAlertSummary | null;
    return props ? isNwsAlertActive(props) : true;
  });
  const pruned = { ...mapGeoJson, features: activeFeatures };
  return {
    status: 'ok',
    data: {
      fingerprint,
      mapGeoJson: pruned,
      legend: legendFromFeatures(activeFeatures),
    },
    issuedAt: mergedResult.issuedAt,
    validFrom: null,
    validTo: null,
    sourceUrl: NWS_ALERTS_ACTIVE_NE_DEF.url,
  };
}

const readMapGeoCached = cachedSourceRead({
  cacheKey: [NWS_ALERTS_ACTIVE_NE_DEF.id, 'map-geo'],
  def: NWS_ALERTS_ACTIVE_NE_DEF,
  read: loadCachedAlertMapGeo,
});

function mapGeoMatchesFingerprint(
  mapResult: SourceResult<CachedAlertMapGeo>,
  fingerprint: string,
): mapResult is SourceResult<CachedAlertMapGeo> & { status: 'ok'; data: CachedAlertMapGeo } {
  return mapResult.status === 'ok' && mapResult.data?.fingerprint === fingerprint;
}

async function resolveAlertMapGeo(
  raw: GeoFeature[],
  fingerprint: string,
): Promise<{ mapGeoJson: GeoJSON.FeatureCollection; legend: NwsAlertsBundle['legend'] }> {
  const cached = await readMapGeoCached();
  if (mapGeoMatchesFingerprint(cached, fingerprint)) {
    return { mapGeoJson: cached.data.mapGeoJson, legend: cached.data.legend };
  }
  try {
    const mapGeoJson = await enrichFeatures(raw);
    const activeFeatures = mapGeoJson.features.filter((feature) => {
      const props = feature.properties as NwsAlertSummary | null;
      return props ? isNwsAlertActive(props) : true;
    });
    const pruned = { ...mapGeoJson, features: activeFeatures };
    return { mapGeoJson: pruned, legend: legendFromFeatures(activeFeatures) };
  } catch {
    if (mapGeoMatchesFingerprint(cached, fingerprint)) {
      return { mapGeoJson: cached.data.mapGeoJson, legend: cached.data.legend };
    }
    return { mapGeoJson: { type: 'FeatureCollection', features: [] }, legend: [] };
  }
}

export async function readNwsAlertsActiveNe(): Promise<SourceResult<NwsAlertsBundle>> {
  const mergedResult = await readMergedCached();
  if (mergedResult.status !== 'ok' || !mergedResult.data) {
    return {
      status: mergedResult.status,
      data: null,
      issuedAt: mergedResult.issuedAt,
      validFrom: mergedResult.validFrom,
      validTo: mergedResult.validTo,
      sourceUrl: mergedResult.sourceUrl,
      error: mergedResult.error,
    };
  }
  const { alerts, raw } = activeMerged(mergedResult.data);
  const fingerprint = alertsFingerprint(alerts);
  const { mapGeoJson, legend } = await resolveAlertMapGeo(raw, fingerprint);
  return {
    status: 'ok',
    data: { alerts, mapGeoJson, legend },
    issuedAt: mergedResult.issuedAt,
    validFrom: null,
    validTo: null,
    sourceUrl: NWS_ALERTS_ACTIVE_NE_DEF.url,
  };
}

/** List-only alert read for the hub strip and site search — no zone geometry fetches. */
export async function readNwsAlertsActiveNeSummaries(): Promise<SourceResult<{ alerts: NwsAlertSummary[] }>> {
  const mergedResult = await readMergedCached();
  if (mergedResult.status !== 'ok' || !mergedResult.data) {
    return {
      status: mergedResult.status,
      data: null,
      issuedAt: mergedResult.issuedAt,
      validFrom: mergedResult.validFrom,
      validTo: mergedResult.validTo,
      sourceUrl: mergedResult.sourceUrl,
      error: mergedResult.error,
    };
  }
  const alerts = mergedResult.data.alerts.filter((row) => isNwsAlertActive(row));
  return {
    status: 'ok',
    data: { alerts },
    issuedAt: mergedResult.issuedAt,
    validFrom: null,
    validTo: null,
    sourceUrl: NWS_ALERTS_ACTIVE_NE_DEF.url,
  };
}