/** Plain-language popup lines built from state GIS attributes. No raw field names reach the popup. */

type Props = Record<string, unknown>;

function text(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\s+/g, ' ').trim();
}

function num(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;
}

function join(parts: string[], sep: string): string {
  return parts.filter(Boolean).join(sep);
}

/** NY DEC trout layers (0 and 1): management category and stocking, one line. */
export function nyTroutDetail(props: Props): string {
  const category = text(props.MGMTCAT);
  const schedule = text(props.SCHEDULE);
  const total = num(props.TOTALTROUT);
  const species = text(props.STOCKEDSPECIES).replace(/[,\s]+$/, '').toLowerCase();
  const stocked = schedule || total || species
    ? `Stocked: ${join([
        schedule,
        total ? `${total.toLocaleString('en-US')} ${species || 'trout'}` : species,
      ], ', ')}`
    : '';
  return join([category, stocked], ' · ');
}

/** NY DEC harvest, catch-and-release and extra restriction text, as the official wording. */
export function nyTroutRegulation(props: Props): string {
  return join([text(props.HARVESTREG), text(props.CRREG), text(props.RESTRICTIONS)], ' ');
}

const VT_SPECIES: [string, string][] = [
  ['BrookTrout', 'brook trout'],
  ['BrownTrout', 'brown trout'],
  ['RainbowTrout', 'rainbow trout'],
  ['LakeTrout', 'lake trout'],
  ['LandlockedSalmon', 'landlocked salmon'],
  ['SmallmouthBass', 'smallmouth bass'],
  ['LargemouthBass', 'largemouth bass'],
  ['NorthernPike', 'northern pike'],
  ['Walleye', 'walleye'],
  ['YellowPerch', 'yellow perch'],
  ['Muskellunge', 'muskellunge'],
  ['ChainPickerel', 'chain pickerel'],
  ['BlackCrappie', 'black crappie'],
  ['WhiteCrappie', 'white crappie'],
  ['Panfish', 'panfish'],
  ['Bullhead', 'bullhead'],
  ['Burbot', 'burbot'],
  ['LakeWhitefish', 'lake whitefish'],
  ['RainbowSmelt', 'rainbow smelt'],
  ['AmericanShad', 'American shad'],
  ['WhitePerch', 'white perch'],
  ['ChannelCatfish', 'channel catfish'],
  ['Carp', 'carp'],
  ['Bowfin', 'bowfin'],
  ['LongnoseGar', 'longnose gar'],
  ['Sheepshead', 'sheepshead'],
];

const MAX_SPECIES = 6;

function isYes(value: unknown): boolean {
  return text(value).toLowerCase() === 'yes';
}

/** VT fishing access: type, ramp, dock and the species the state lists for the site. */
export function vtAccessDetail(props: Props): string {
  const accessType = text(props.AccessType);
  const ramp = text(props.RampType);
  const hasRamp = ramp && !/^(none|no)$/i.test(ramp);
  const dock = text(props.Dock);
  const species = VT_SPECIES.filter(([field]) => isYes(props[field])).map(([, label]) => label);
  const shown = species.slice(0, MAX_SPECIES).join(', ');
  const more = species.length > MAX_SPECIES ? ` and ${species.length - MAX_SPECIES} more` : '';
  return join([
    accessType,
    hasRamp ? `${ramp} ramp` : '',
    dock ? `Dock: ${dock.toLowerCase()}` : '',
    shown ? `${shown}${more}` : '',
  ], ' · ');
}

const LAKE_CLASS_LABEL: Record<string, { lakeClass: 'cold' | 'warm' | 'mixed'; label: string }> = {
  coldwater: { lakeClass: 'cold', label: 'Coldwater fishery' },
  warmwater: { lakeClass: 'warm', label: 'Warmwater fishery' },
  'cold/warm': { lakeClass: 'mixed', label: 'Cold and warm water fishery' },
};

/** NH Freshwater Fishing Guide class. Blank or unknown classes return null, so the lake is left off. */
export function nhLakeClass(props: Props): { lakeClass: 'cold' | 'warm' | 'mixed'; label: string } | null {
  return LAKE_CLASS_LABEL[text(props.FISHERY).toLowerCase()] ?? null;
}

/**
 * NH lake guide popup line. The guide's species column is short codes with no key in the data,
 * so species are left off rather than guessed.
 */
export function nhLakeGuideDetail(props: Props): string {
  const cls = nhLakeClass(props);
  const rounded = typeof props.ACRES === 'number' && props.ACRES > 0 ? Math.max(1, Math.round(props.ACRES)) : 0;
  const acres = rounded ? `${rounded.toLocaleString('en-US')} ${rounded === 1 ? 'acre' : 'acres'}` : '';
  const access = text(props.ACCESS);
  const notes = text(props.NOTES1);
  return join([cls?.label ?? '', acres, access ? `Access: ${access}` : '', notes], ' · ');
}

/** VT Fish & Wildlife facilities are offices, labs, hatcheries and camps, not fishing spots. */
export function vtFacilityDetail(props: Props): string {
  const place = join([text(props.Address), text(props.Town)], ', ');
  return join([place, 'Facility location only, not a fishing access point'], ' · ');
}

export function vtFamilyFishingDetail(props: Props): string {
  return join([text(props.StreetAddress), text(props.Town)], ', ');
}

// ---------------------------------------------------------------------------
// Massachusetts
// ---------------------------------------------------------------------------

const MA_FACILITY_TYPES: Record<string, string> = {
  A: 'General access',
  B: 'Fisherman access',
  C: 'Cartop access',
  D: 'Canoe access',
  E: 'Sport fishing pier',
  F: 'Shore fishing area',
};

function maTypeCodes(props: Props): string[] {
  return text(props.FACILITY_TYPE).split(',').map((c) => c.trim().toUpperCase()).filter(Boolean);
}

/** MassWildlife OFBA site → map kind. A code containing E is a sport fishing pier. */
export function maOfbaKind(props: Props): 'fishing_pier' | 'boat_launch' | 'fishing_access' {
  if (maTypeCodes(props).includes('E')) return 'fishing_pier';
  const ramp = text(props.RAMPTYPE);
  return ramp && !/^(none|no)$/i.test(ramp) ? 'boat_launch' : 'fishing_access';
}

/**
 * OFBA popup line. The state's FISH_CODES column is numbers with no key in the data,
 * so fish are left off rather than guessed.
 */
export function maOfbaDetail(props: Props): string {
  const types = maTypeCodes(props).map((c) => MA_FACILITY_TYPES[c]).filter(Boolean);
  const ramp = text(props.RAMPTYPE);
  const parking = text(props.PARKING);
  const fee = text(props.FEE).toLowerCase();
  const restricted = text(props.RESTRICTED).toLowerCase();
  const comments = text(props.COMMENTS);
  const coastal = text(props.COASTAL_ACCESS).toLowerCase() === 'yes' ? 'Coastal' : '';
  const accessible = text(props.BARRIER_FREE).toLowerCase() === 'yes' ? 'Barrier free' : '';
  return join([
    types.join(', '),
    ramp ? `${ramp} ramp` : '',
    parking ? `Parking: ${parking}` : '',
    fee === 'yes' ? 'Fee' : '',
    restricted === 'yes' ? 'Restricted use' : '',
    coastal,
    accessible,
    comments,
  ], ' · ');
}

const MA_DATE = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  year: 'numeric',
  month: 'short',
  day: 'numeric',
});

export type MaStockingStatus = {
  kind: 'stocked_water' | 'stocking_planned';
  detail: string;
};

/**
 * MassWildlife's own map says a dated record is "already stocked" and a waterbody on this
 * season's plan with no date is "not yet stocked". `Planned = N` means not on this season's plan,
 * and is returned as null so it stays off the map. Dates are shown exactly as published.
 */
export function maStockingStatus(props: Props, nowMs: number): MaStockingStatus | null {
  const planned = text(props.Planned).toUpperCase() === 'Y';
  const stockedAt = typeof props.Stocked_Date_min === 'number' && props.Stocked_Date_min > 0 ? props.Stocked_Date_min : null;
  if (!planned) return null;

  const season = text(props.Season);
  const seasonLine = season === 'Both' ? 'Spring and fall water' : season ? `${season} water` : '';
  const trips = typeof props.join_count === 'number' && props.join_count > 1 ? `${props.join_count} stockings recorded` : '';

  if (stockedAt !== null && stockedAt <= nowMs) {
    return {
      kind: 'stocked_water',
      detail: join([`Stocked ${MA_DATE.format(stockedAt)} (earliest this season)`, trips, seasonLine], ' · '),
    };
  }
  return {
    kind: 'stocking_planned',
    detail: join([
      stockedAt !== null ? `Planned for ${MA_DATE.format(stockedAt)}, not yet stocked` : 'On this season\'s plan, not yet stocked',
      seasonLine,
    ], ' · '),
  };
}
