import type { AvalancheProductBundle } from '@/lib/mountain-weather/avalanche-types';
import type { SourceResult } from '@/lib/mountain-weather/source-types';

/** Official NAC v2 query URL (zone_id is the map-layer feature id, not the bulletin product id). */
export function avalancheProductQueryUrl(centerId: string, zoneId: number): string {
  const params = new URLSearchParams({
    type: 'forecast',
    center_id: centerId,
    zone_id: String(zoneId),
  });
  return `https://api.avalanche.org/v2/public/product?${params}`;
}

export function avalancheHasProse(bundle: AvalancheProductBundle): boolean {
  return Boolean(bundle.bottomLine?.trim() || bundle.hazardDiscussion?.trim());
}

/** Summary bulletins and other “no rating” products with forecaster text. */
export function isGeneralAvalancheInformation(bundle: AvalancheProductBundle): boolean {
  if (bundle.productType === 'summary') return avalancheHasProse(bundle);
  if (bundle.dangerLevel === -1 || bundle.dangerLevel === null) return avalancheHasProse(bundle);
  return false;
}

export function hasRatedDanger(bundle: AvalancheProductBundle): boolean {
  return bundle.dangerBands.some((b) => typeof b.dangerLevel === 'number' && b.dangerLevel > 0);
}

export function avalancheCenterHeadline(
  status: SourceResult<AvalancheProductBundle>['status'],
  bundle: AvalancheProductBundle | null,
): string {
  if (status === 'error') return 'Unavailable';
  if (status === 'stale') return 'Expired forecast';
  if (!bundle) return 'No data';
  if (isGeneralAvalancheInformation(bundle)) return 'General avalanche information';
  if (bundle.offSeason) return 'Not issued / off-season';
  if (hasRatedDanger(bundle)) return 'Active forecast';
  return 'Active forecast';
}

export function avalancheBulletinIsLive(
  status: SourceResult<AvalancheProductBundle>['status'],
  bundle: AvalancheProductBundle | null,
): boolean {
  if (!bundle || status === 'error') return false;
  if (status === 'ok' || status === 'stale') {
    if (isGeneralAvalancheInformation(bundle)) return avalancheHasProse(bundle);
    return !bundle.offSeason && (hasRatedDanger(bundle) || avalancheHasProse(bundle));
  }
  return false;
}