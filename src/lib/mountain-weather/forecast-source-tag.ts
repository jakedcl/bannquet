import { isMountainWfo, mountainWfoOrgLabel, type MountainWfo } from '@/lib/mountain-weather/nws-office';
import { NWS_GRID_BASELINE_DEF } from '@/lib/mountain-weather/registry';
function shortNwsOrg(org: string): string {
  return org.replace(/^National Weather Service\b/, 'NWS').trim();
}

/** Honest source chip for the forecast dashboard header, e.g. `NWS Gray · Grid`. */
export function nwsForecastSourceTag(
  office: MountainWfo | null | undefined,
  product: 'grid' | 'rec',
): string {
  const org =
    office && isMountainWfo(office)
      ? shortNwsOrg(mountainWfoOrgLabel(office))
      : shortNwsOrg(NWS_GRID_BASELINE_DEF.org);
  const label = product === 'rec' ? 'REC' : 'Grid';
  return `${org} · ${label}`;
}