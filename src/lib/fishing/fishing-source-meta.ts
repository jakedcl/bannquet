import { MA_LICENSE_URL, NH_GRANIT_INFO_URL, VT_ANR_INFO_URL } from '@/lib/backcountry/sources';
import { bboxTouchesState, type StateCode } from '@/lib/backcountry/state-bbox';
import { parseBackcountryBbox } from '@/lib/backcountry/parse-bbox';
import {
  COOPS_TIDES_INFO_URL,
  FISHING_STATE_ATTRIBUTION,
  USGS_WATER_DATA_INFO_URL,
  type FishingGisSourceId,
  type FishingState,
} from './fishing-gis-types';
import { fishingCoopsActiveForBbox, fishingUsgsExtraActiveForBbox } from './fishing-coastal-bbox';
import { fishingNyHarborActiveForBbox } from './coops-ny-harbor';
import { NY_DEC_FISHING_INFO_URL } from './ny-dec-types';

export const PA_PFBC_INFO_URL = 'https://www.pa.gov/agencies/fishandboat/fishing';
export const CT_DEEP_FISHING_URL = 'https://portal.ct.gov/deep/fishing';
export const NJ_FW_FISHING_URL = 'https://dep.nj.gov/njfw/fishing/';
export const NJ_CONSUMPTION_ADVISORY_URL = 'https://dep.nj.gov/fishandwildlife/advisories/';
export const RI_DEM_FISHING_URL = 'https://dem.ri.gov/natural-resources-bureau/fish-wildlife';
export const ME_IFW_FISHING_URL = 'https://www.maine.gov/ifw/fishing-boating/fishing/';
export const ME_CONSUMPTION_ADVISORY_URL =
  'https://www.maine.gov/ifw/fishing-boating/fishing/laws-rules/consumption-advisory.html';

/**
 * Client-safe facts about each fishing GIS source (no loaders, so the map bundle stays light).
 * The server-side registry in `fishing-source-registry.ts` adds the loader for each entry.
 * Adding a state: one entry here, one loader file, one registry entry, tests.
 */
export type FishingSourceMeta = {
  id: FishingGisSourceId;
  state: FishingState;
  /** Short map credit. */
  attribution: string;
  /** Official public page (not a raw REST URL). */
  infoUrl: string;
};

export const FISHING_SOURCE_META: readonly FishingSourceMeta[] = [
  { id: 'ny-dec', state: 'NY', attribution: FISHING_STATE_ATTRIBUTION['ny-dec'], infoUrl: NY_DEC_FISHING_INFO_URL },
  { id: 'vt', state: 'VT', attribution: FISHING_STATE_ATTRIBUTION.vt, infoUrl: VT_ANR_INFO_URL },
  { id: 'nh', state: 'NH', attribution: FISHING_STATE_ATTRIBUTION.nh, infoUrl: NH_GRANIT_INFO_URL },
  { id: 'ma', state: 'MA', attribution: FISHING_STATE_ATTRIBUTION.ma, infoUrl: MA_LICENSE_URL },
  { id: 'pa', state: 'PA', attribution: FISHING_STATE_ATTRIBUTION.pa, infoUrl: PA_PFBC_INFO_URL },
  { id: 'ct', state: 'CT', attribution: FISHING_STATE_ATTRIBUTION.ct, infoUrl: CT_DEEP_FISHING_URL },
  { id: 'nj', state: 'NJ', attribution: FISHING_STATE_ATTRIBUTION.nj, infoUrl: NJ_FW_FISHING_URL },
  { id: 'ri', state: 'RI', attribution: FISHING_STATE_ATTRIBUTION.ri, infoUrl: RI_DEM_FISHING_URL },
  { id: 'me', state: 'ME', attribution: FISHING_STATE_ATTRIBUTION.me, infoUrl: ME_IFW_FISHING_URL },
  { id: 'coops', state: 'MA', attribution: FISHING_STATE_ATTRIBUTION.coops, infoUrl: COOPS_TIDES_INFO_URL },
  {
    id: 'coops-harbor',
    state: 'NY',
    attribution: FISHING_STATE_ATTRIBUTION['coops-harbor'],
    infoUrl: COOPS_TIDES_INFO_URL,
  },
  { id: 'usgs-extra', state: 'MA', attribution: FISHING_STATE_ATTRIBUTION['usgs-extra'], infoUrl: USGS_WATER_DATA_INFO_URL },
];

export function fishingSourceMeta(id: string): FishingSourceMeta | undefined {
  return FISHING_SOURCE_META.find((meta) => meta.id === id);
}

export function fishingSourceActiveForBbox(id: FishingGisSourceId, bbox: string): boolean {
  if (id === 'coops') return fishingCoopsActiveForBbox(bbox);
  if (id === 'coops-harbor') return fishingNyHarborActiveForBbox(bbox);
  if (id === 'usgs-extra') return fishingUsgsExtraActiveForBbox(bbox);
  const meta = fishingSourceMeta(id);
  const parsed = parseBackcountryBbox(bbox);
  return Boolean(meta && parsed && bboxTouchesState(parsed, meta.state as StateCode));
}
