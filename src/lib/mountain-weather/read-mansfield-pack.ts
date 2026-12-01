import type { MansfieldProfile, MansfieldSnowClimatology } from '@/lib/mountain-weather/mansfield-types';
import { readMansfieldProfile } from '@/lib/mountain-weather/readers/btv-mansfield-profile';
import { readMansfieldSnowClimatology } from '@/lib/mountain-weather/readers/btv-mmn-climatology';
import {
  NWS_BTV_MANSFIELD_PROFILE_DEF,
  NWS_BTV_MMN_SNOW_CLIM_DEF,
} from '@/lib/mountain-weather/registry';
import type { SourceDef, SourceResult } from '@/lib/mountain-weather/source-types';

export type MansfieldPackData = {
  profile: SourceResult<MansfieldProfile>;
  climatology: SourceResult<MansfieldSnowClimatology>;
};

const PACK_SOURCES: { key: keyof MansfieldPackData; def: SourceDef }[] = [
  { key: 'profile', def: NWS_BTV_MANSFIELD_PROFILE_DEF },
  { key: 'climatology', def: NWS_BTV_MMN_SNOW_CLIM_DEF },
];

export function mansfieldPackSourceDefs(): typeof PACK_SOURCES {
  return PACK_SOURCES;
}

export async function readMansfieldPack(placeId: string): Promise<MansfieldPackData | null> {
  if (placeId !== 'mount-mansfield') return null;
  const [profile, climatology] = await Promise.all([readMansfieldProfile(), readMansfieldSnowClimatology()]);
  return { profile, climatology };
}
