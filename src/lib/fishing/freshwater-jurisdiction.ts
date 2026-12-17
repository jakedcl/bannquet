import {
  CT_DEEP_FISHING_URL,
  ME_CONSUMPTION_ADVISORY_URL,
  ME_IFW_FISHING_URL,
  NJ_CONSUMPTION_ADVISORY_URL,
  NJ_FW_FISHING_URL,
  PA_PFBC_INFO_URL,
  RI_DEM_FISHING_URL,
} from '@/lib/fishing/fishing-source-meta';
import { MA_LICENSE_URL, VT_ANR_INFO_URL } from '@/lib/backcountry/sources';
import { NY_DEC_FISHING_INFO_URL } from '@/lib/fishing/ny-dec-types';
import { TROUT_SOURCE } from '@/lib/fishing/trout';
import { freshwaterStateCode, type FreshwaterState } from '@/lib/fishing/freshwater-states';
import { STOCKING_LINKS } from '@/lib/fishing/freshwater-states';

export type OfficialRulesLink = { label: string; href: string };

function stateFromName(name: string | null | undefined): FreshwaterState | null {
  if (!name) return null;
  return freshwaterStateCode(name);
}

export function officialFreshwaterRegLinks(stateName: string | null | undefined): OfficialRulesLink[] {
  const code = stateFromName(stateName);
  switch (code) {
    case 'ny':
      return [
        { label: 'NYS DEC freshwater fishing', href: NY_DEC_FISHING_INFO_URL },
        { label: 'NYS DEC statewide trout regulations', href: TROUT_SOURCE },
      ];
    case 'nj':
      return [{ label: 'NJ Fish & Wildlife — freshwater fishing', href: NJ_FW_FISHING_URL }];
    case 'pa':
      return [{ label: 'Pennsylvania Fish & Boat Commission', href: PA_PFBC_INFO_URL }];
    case 'ct':
      return [{ label: 'CT DEEP — fishing', href: CT_DEEP_FISHING_URL }];
    case 'ri':
      return [{ label: 'RI DEM — fish & wildlife', href: RI_DEM_FISHING_URL }];
    case 'ma':
      return [{ label: 'MassWildlife fishing', href: MA_LICENSE_URL }];
    case 'vt':
      return [{ label: 'Vermont Fish & Wildlife — fishing regulations', href: VT_ANR_INFO_URL }];
    case 'nh':
      return [{ label: 'NH Fish and Game — fishing', href: 'https://www.wildlife.nh.gov/fishing-new-hampshire' }];
    case 'me':
      return [{ label: 'Maine IFW — fishing laws and rules', href: ME_IFW_FISHING_URL }];
    default:
      return [{ label: 'USGS Water Data for the nation', href: 'https://waterdata.usgs.gov/nwis' }];
  }
}

export function officialFreshwaterConsumptionLinks(stateName: string | null | undefined): OfficialRulesLink[] {
  const code = stateFromName(stateName);
  switch (code) {
    case 'ny':
      return [{ label: 'NYS DEC fish health advisories', href: 'https://dec.ny.gov/environmental-protection/water/fish-health-advisories' }];
    case 'nj':
      return [{ label: 'NJ Fish & Wildlife consumption advisories', href: NJ_CONSUMPTION_ADVISORY_URL }];
    case 'me':
      return [{ label: 'Maine IFW fish consumption advisory', href: ME_CONSUMPTION_ADVISORY_URL }];
    default:
      return [];
  }
}

export function stockingLinksForState(stateName: string | null | undefined): OfficialRulesLink[] {
  const code = stateFromName(stateName);
  if (!code) return [];
  return (STOCKING_LINKS[code] ?? []).map((row) => ({ label: row.label, href: row.href }));
}