import { gisKindToWaterType } from '@/lib/fishing/fishing-waters';
import { mountainGaugePageHref } from '@/lib/fishing/gauges';
import type { FishingGisKind } from '@/lib/fishing/fishing-gis-types';

export type BannquetPageLink = { href: string; label: string };

const LINK_ONLY_TYPES = new Set(['ocean_area', 'artificial_reef', 'consumption_advisory']);

function saltwaterPlaceHref(kind: FishingGisKind, featureId: string, objectId: string): BannquetPageLink | null {
  const type = gisKindToWaterType(kind);
  if (LINK_ONLY_TYPES.has(type)) return null;
  if (type === 'tide_station' && objectId) {
    return {
      href: `/fishing/saltwater?station=${encodeURIComponent(objectId)}`,
      label: 'Saltwater board',
    };
  }
  const saltKinds: FishingGisKind[] = [
    'coastal_access',
    'harbor_met',
    'harbor_water_level',
  ];
  if (!saltKinds.includes(kind) || !featureId) return null;
  if (LINK_ONLY_TYPES.has(type)) return null;
  return { href: `/fishing/saltwater/place/${encodeURIComponent(featureId)}`, label: 'Saltwater place' };
}

/** Internal Bannquet page for a GIS feature, only when a real page exists. */
export function fishingGisBannquetLink(
  properties: Record<string, string | undefined>,
  featureId?: string,
): BannquetPageLink | null {
  const explicit = (properties.bannquetHref ?? '').trim();
  if (explicit.startsWith('/')) {
    const gaugeHref = /^\/fishing\/(\d+)$/.exec(explicit);
    if (gaugeHref) {
      const href = mountainGaugePageHref(gaugeHref[1]);
      return href ? { href, label: 'Gauge page' } : null;
    }
    const label =
      explicit.startsWith('/fishing/saltwater') ? 'Saltwater place'
        : explicit.startsWith('/fishing/freshwater') ? 'Freshwater board'
          : 'Page';
    return { href: explicit, label };
  }

  const kind = (properties.kind ?? '') as FishingGisKind;
  const objectId = (properties.objectId ?? '').trim();
  const id = (featureId ?? '').trim();

  if (kind === 'usgs_flow' && objectId) {
    const href = mountainGaugePageHref(objectId);
    return href ? { href, label: 'Gauge page' } : null;
  }

  const salt = saltwaterPlaceHref(kind, id, objectId);
  if (salt) return salt;

  return null;
}