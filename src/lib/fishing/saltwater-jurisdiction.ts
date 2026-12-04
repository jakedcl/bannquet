import {
  CT_DEEP_FISHING_URL,
  ME_CONSUMPTION_ADVISORY_URL,
  ME_IFW_FISHING_URL,
  NJ_CONSUMPTION_ADVISORY_URL,
  NJ_FW_FISHING_URL,
  RI_DEM_FISHING_URL,
} from '@/lib/fishing/fishing-source-meta';
import { MA_LICENSE_URL } from '@/lib/backcountry/sources';
import { MARINE_REGS_SOURCE } from '@/lib/fishing/marine-regs';
import { ADVISORIES_SOURCE } from '@/lib/fishing/advisories';
import type { SaltwaterPlace } from '@/lib/fishing/saltwater-place';
import type { SaltwaterRow } from '@/lib/fishing/saltwater-rows';

export type SaltwaterJurisdiction = 'ny' | 'nj' | 'ct' | 'ri' | 'ma' | 'me' | 'other';

const STATE_TO_JURISDICTION: Record<string, SaltwaterJurisdiction> = {
  NY: 'ny',
  NJ: 'nj',
  CT: 'ct',
  RI: 'ri',
  MA: 'ma',
  ME: 'me',
};

export function jurisdictionForPlace(place: SaltwaterPlace): SaltwaterJurisdiction {
  const key = place.state?.trim().toUpperCase() ?? '';
  return STATE_TO_JURISDICTION[key] ?? 'other';
}

/** Jurisdiction for a two-letter state label such as a row's `stateLabel`. */
export function jurisdictionForState(label: string | null | undefined): SaltwaterJurisdiction {
  return STATE_TO_JURISDICTION[label?.trim().toUpperCase() ?? ''] ?? 'other';
}

export type OfficialRulesLink = {
  label: string;
  href: string;
};

export function officialSaltwaterRulesLinks(jurisdiction: SaltwaterJurisdiction): OfficialRulesLink[] {
  switch (jurisdiction) {
    case 'ny':
      return [{ label: 'NYS DEC recreational saltwater regulations', href: MARINE_REGS_SOURCE }];
    case 'nj':
      return [{ label: 'NJ Fish & Wildlife — saltwater fishing', href: NJ_FW_FISHING_URL }];
    case 'ct':
      return [{ label: 'CT DEEP — fishing', href: CT_DEEP_FISHING_URL }];
    case 'ri':
      return [{ label: 'RI DEM — fish & wildlife', href: RI_DEM_FISHING_URL }];
    case 'ma':
      return [{ label: 'Massachusetts marine recreational fishing', href: MA_LICENSE_URL }];
    case 'me':
      return [{ label: 'Maine IFW — saltwater fishing', href: ME_IFW_FISHING_URL }];
    default:
      return [
        { label: 'NOAA tides & currents (nearest station)', href: 'https://tidesandcurrents.noaa.gov/' },
      ];
  }
}

export function officialConsumptionLinks(jurisdiction: SaltwaterJurisdiction): OfficialRulesLink[] {
  switch (jurisdiction) {
    case 'ny':
      return [{ label: 'NYS DOH fish advisories (New York City marine)', href: ADVISORIES_SOURCE }];
    case 'nj':
      return [{ label: 'NJ Fish & Wildlife consumption advisories', href: NJ_CONSUMPTION_ADVISORY_URL }];
    case 'me':
      return [{ label: 'Maine IFW fish consumption advisory', href: ME_CONSUMPTION_ADVISORY_URL }];
    default:
      return [];
  }
}

export function gisConsumptionRows(rows: SaltwaterRow[]): SaltwaterRow[] {
  return rows.filter((row) => row.kind === 'Fish advisory');
}

export function isNyJurisdiction(jurisdiction: SaltwaterJurisdiction): boolean {
  return jurisdiction === 'ny';
}