/** Plain-language popup lines built from state GIS attributes. No raw field names reach the popup. */

import { PA_PFBC_INFO_URL } from './fishing-source-meta';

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

/** Species flags the state lists at a VT access site (comma-separated). */
export function vtAccessSpecies(props: Props): string | null {
  const species = VT_SPECIES.filter(([field]) => isYes(props[field])).map(([, label]) => label);
  return species.length > 0 ? species.join(', ') : null;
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

/** NH guide species codes are shown as stored, not expanded. */
export function nhLakeSpeciesDisplay(props: Props): string | null {
  const raw = text(props.SPECIES);
  return raw ? `${raw} (guide code)` : null;
}

export function nhLakeDepthNote(props: Props): string | null {
  const avg = typeof props.DEPTHAVG === 'number' && props.DEPTHAVG > 0 ? Math.round(props.DEPTHAVG) : null;
  const max = typeof props.DEPTHMAX === 'number' && props.DEPTHMAX > 0 ? Math.round(props.DEPTHMAX) : null;
  if (avg && max) return `Depth avg ${avg} ft, max ${max} ft (NH guide)`;
  if (max) return `Depth max ${max} ft (NH guide)`;
  if (avg) return `Depth avg ${avg} ft (NH guide)`;
  return null;
}

function nhTruthyRamp(value: unknown): boolean {
  const raw = text(value)?.toLowerCase();
  if (!raw) return false;
  return raw !== 'n' && raw !== 'no' && raw !== 'none';
}

export function nhAccessKind(props: Props): 'boat_launch' | 'fishing_access' {
  if (nhTruthyRamp(props.RAMP) || nhTruthyRamp(props.ramp)) return 'boat_launch';
  const prim = text(props.prim_use);
  if (prim === 'Boat' || prim === 'Cartop') return 'boat_launch';
  const dock = text(props.DOCK) ?? text(props.dock);
  if (dock?.toLowerCase() === 'y') return 'boat_launch';
  return 'fishing_access';
}

export function nhAccessDetail(props: Props): string {
  return join([
    text(props.ACCESS_TYP) ? `Access: ${text(props.ACCESS_TYP)}` : '',
    nhTruthyRamp(props.RAMP) || nhTruthyRamp(props.ramp) ? 'Boat ramp' : '',
    text(props.DOCK) === 'Y' || text(props.dock)?.toLowerCase() === 'y' ? 'Dock' : '',
    text(props.prim_use) ? `Use: ${text(props.prim_use)}` : '',
  ], ' · ');
}

export function nhStockedStreamInfo(props: Props): string {
  const stocked = text(props.STOCKED);
  const summary = text(props.BT_SUM);
  return join([stocked ? `Stocked: ${stocked}` : '', summary ? `BT_SUM: ${summary}` : ''], ' · ')
    || 'Stocked stream (NH Fish & Game GIS)';
}

export function nhStockedLakeInfo(props: Props): string {
  const stocked = text(props.STOCKED);
  const note = text(props.NHFISHNOTE);
  return join([stocked ? `Stocked: ${stocked}` : '', note], ' · ') || 'Stocked lake (NH Fish & Game GIS)';
}

export function nhKidsPondInfo(props: Props): string {
  const comment = text(props.Comment);
  return comment ? `Kids pond · ${comment}` : 'Kids fishing pond (NH Fish & Game GIS)';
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

// ---------------------------------------------------------------------------
// Pennsylvania
// ---------------------------------------------------------------------------

function yes(value: unknown): boolean {
  return /^y/i.test(text(value));
}

/** PFBC access point → map kind. A pier wins over a ramp. */
export function paAccessKind(props: Props): 'fishing_pier' | 'boat_launch' | 'fishing_access' {
  if (yes(props.PIER)) return 'fishing_pier';
  if (yes(props.RAMP)) return 'boat_launch';
  return 'fishing_access';
}

/**
 * PFBC access popup line. The accessibility codes (1, 2, 3, U) and fee code "M" have no key in the
 * data, so they are left off.
 */
export function paAccessDetail(props: Props): string {
  const ramp = yes(props.RAMP) ? (yes(props.RAMP_PAVE) ? 'Paved ramp' : 'Ramp') : '';
  return join([
    yes(props.PIER) ? 'Fishing pier' : '',
    ramp,
    yes(props.SHORE_FISH) ? 'Shore fishing' : '',
    yes(props.DOCK) ? 'Dock' : '',
    text(props.HP_FullDes),
    text(props.Parking_Fu) ? `Parking: ${text(props.Parking_Fu).toLowerCase()}` : '',
    text(props.FEE).toUpperCase() === 'Y' ? 'Fee' : '',
    text(props.OWNER) ? `Owner: ${text(props.OWNER)}` : '',
  ], ' · ');
}

function troutKinds(value: unknown): string {
  const raw = text(value).toLowerCase();
  const kinds = ['brook', 'brown', 'rainbow'].filter((k) => raw.includes(k));
  if (!kinds.length) return '';
  return `${kinds.length > 1 ? `${kinds.slice(0, -1).join(', ')} and ${kinds.at(-1)}` : kinds[0]} trout`;
}

function sectionLimits(props: Props): string {
  const up = text(props.SecUpper_1);
  const down = text(props.SecLower_1);
  return up && down ? `From ${up} to ${down}` : '';
}

export function paClassADetail(props: Props): string {
  const fish = troutKinds(props.Fishery);
  return join([fish ? `Class A wild ${fish}` : 'Class A wild trout', 'Not stocked', sectionLimits(props)], ' · ');
}

export function paWildernessDetail(props: Props): string {
  const designated = typeof props.SecMgmtPro === 'number' && props.SecMgmtPro > 0
    ? `designated ${new Date(props.SecMgmtPro).getUTCFullYear()}`
    : '';
  return join([join(['Wilderness trout stream', designated], ', '), sectionLimits(props)], ' · ');
}

export function paReproductionDetail(props: Props): string {
  return join([
    'Wild trout reproduce here. This is a biological finding, and the water may also be stocked',
    text(props.Limits),
  ], ' · ');
}

export function paStockedDetail(props: Props, year: string | null): string {
  return join([
    year ? `On the ${year} trout stocking list (no stocking dates in this data)` : 'On the trout stocking list (no stocking dates in this data)',
    sectionLimits(props),
  ], ' · ');
}

/** Official short rule text. The internal "Sec Mgmt Code #62" tag is dropped; the words are kept. */
export function paSpecialRegulation(props: Props): string {
  return join(
    [props.Spec_Reg_1, props.Spec_Reg_2, props.Spec_Reg_3].map((v) => text(v).replace(/\s*Sec Mgmt Code #\d+\s*$/i, '')),
    '; ',
  );
}

const PA_BFW_SPECIES: [string, string][] = [
  ['Brook_trou', 'brook trout'],
  ['Brook_Tr_1', 'brook trout'],
  ['Brown_Trou', 'brown trout'],
  ['Brown_Tr_1', 'brown trout'],
  ['Rainbow_Tr', 'rainbow trout'],
  ['Rainbow_1', 'rainbow trout'],
  ['Smallmouth', 'smallmouth bass'],
  ['Largemouth', 'largemouth bass'],
  ['Striped_Ba', 'striped bass'],
  ['Striped_1', 'striped bass'],
  ['White_Bass', 'white bass'],
  ['Walleye', 'walleye'],
  ['Muskellung', 'muskellunge'],
  ['Tiger_Musk', 'tiger muskellunge'],
  ['Northern_P', 'northern pike'],
  ['Chain_Pick', 'chain pickerel'],
  ['Yellow_Per', 'yellow perch'],
  ['Black_Crap', 'black crappie'],
  ['White_Crap', 'white crappie'],
  ['Bluegill', 'bluegill'],
  ['Pumpkinsee', 'pumpkinseed'],
  ['Bullheads', 'bullheads'],
  ['Channel_Ca', 'channel catfish'],
  ['Flathead_C', 'flathead catfish'],
  ['Common_Car', 'common carp'],
];

/**
 * PFBC Best Fishing Waters: which fish, grouped by the state's own category words.
 * A second column (name ending in _1) is used only when its value says its category; a bare
 * "Yes" there could mean something else, so it is left off.
 */
/** PFBC hatchery popup line. Hatcheries are not public fishing access sites. */
export function paHatcheryDetail(props: Props): string {
  const species = join([
    yes(props.TROUT) ? 'Trout' : '',
    yes(props.WARM_COOL) ? 'Warm- and cool-water fish' : '',
    yes(props.STEEL_SALM) ? 'Steelhead' : '',
  ], ' · ');
  const county = text(props.COUNTY);
  return join([
    'State fish hatchery',
    'Hatchery location, not a fishing access point',
    county ? `${county} County` : '',
    species,
    yes(props.VISITOR_CE) ? 'Visitor center' : '',
  ], ' · ');
}

/** Legacy fishandboat.com hatchery pages are still official PFBC links. */
export function paHatcheryHref(props: Props): string {
  const link = text(props.Link);
  if (/^https?:\/\/(www\.)?(pa\.gov|fishandboat\.com)\//i.test(link)) {
    return link.replace(/^http:\/\//i, 'https://');
  }
  return PA_PFBC_INFO_URL;
}

export function paBestFishingDetail(props: Props): string {
  const byCategory = new Map<string, string[]>();
  for (const [field, species] of PA_BFW_SPECIES) {
    const value = text(props[field]);
    if (!/^yes/i.test(value)) continue;
    const category = /^yes\s*-\s*(.+?)\s*(BFW Category)?$/i.exec(value)?.[1]?.trim() ?? '';
    if (field.endsWith('_1') && !category) continue;
    const key = category.toLowerCase();
    const list = byCategory.get(key) ?? [];
    if (!list.includes(species)) list.push(species);
    byCategory.set(key, list);
  }
  const parts = [...byCategory.entries()].map(([category, list]) =>
    category ? `${list.join(', ')} (${category})` : list.join(', '),
  );
  return parts.length ? `Best for ${parts.join('; ')}` : '';
}

function epochMsToUsDate(value: unknown): string | null {
  const ms = num(value);
  if (ms == null || ms < 1) return null;
  try {
    return new Date(ms).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  } catch {
    return null;
  }
}

function njYes(value: unknown): boolean {
  const raw = text(value).toUpperCase();
  return raw === 'Y' || raw === 'YES';
}

export function njCloseToHomeKind(props: Props): 'boat_launch' | 'fishing_access' {
  if (njYes(props.BOAT_RAMP)) return 'boat_launch';
  return 'fishing_access';
}

export function njCloseToHomeDetail(props: Props): string {
  return join([
    njYes(props.BOAT_RAMP) ? 'Boat ramp' : '',
    njYes(props.CAR_TOP_LAUNCH) ? 'Car-top launch' : '',
    njYes(props.OUTBOARD_ALLOWED) ? 'Outboards allowed' : 'No outboards',
    njYes(props.PERMIT_REQ) ? 'Permit required' : '',
    text(props.OWNER) ? `Owner: ${text(props.OWNER)}` : '',
    typeof props.ACRES === 'number' && props.ACRES > 0 ? `${Math.round(props.ACRES)} acres` : '',
  ], ' · ');
}

export function njPublicAccessKind(props: Props): 'fishing_pier' | 'boat_launch' | 'fishing_access' {
  if (njYes(props.PIER)) return 'fishing_pier';
  if (njYes(props.BOATLNCH)) return 'boat_launch';
  return 'fishing_access';
}

export function njPublicAccessDetail(props: Props): string {
  const town = text(props.MUN_LABEL) || text(props.COUNTY_LAB);
  return join([
    text(props.ACCESS_TYP) ? `Access: ${text(props.ACCESS_TYP)}` : '',
    njYes(props.FISHING) ? 'Fishing allowed' : '',
    njYes(props.PARKING) ? 'Parking' : '',
    town ? `Near ${town}` : '',
  ], ' · ');
}

export function njSaltwaterDetail(props: Props): string {
  return join([
    text(props.SHORE_MODE) ? `Shore access: ${text(props.SHORE_MODE)}` : '',
    text(props.SITE_ADDRESS) ? text(props.SITE_ADDRESS) : '',
    text(props.COUNTY) ? `${text(props.COUNTY)} County` : '',
  ], ' · ');
}

/** Significant closure text from NJ stocked waters; always reminds anglers to check current regs. */
export function njStockedRegulation(closures: unknown): string {
  const line = text(closures);
  if (!line || /^none$/i.test(line)) return '';
  if (line.length < 12) return '';
  return `${line} Check current regs.`;
}

export function njStockedStreamDetail(props: Props): string {
  return join([
    'On NJ trout stocking list (schedule on NJ Fish & Wildlife site)',
    text(props.CLOSURES) && !/^none$/i.test(text(props.CLOSURES)) ? text(props.CLOSURES) : '',
  ], ' · ');
}

export function njOceanPrimeDetail(props: Props): string {
  const name = text(props.AREANAME) || text(props.ALTNAME) || 'Ocean area';
  const depth =
    typeof props.DEPTHMIN === 'number' && typeof props.DEPTHMAX === 'number'
      ? `Depth about ${props.DEPTHMIN}–${props.DEPTHMAX} ft`
      : '';
  return join([name, depth], ' · ');
}

export function njReefDetail(props: Props): string {
  return join(['Artificial reef fishing area', text(props.REEF_NAME) ? `Reef: ${text(props.REEF_NAME)}` : ''], ' · ');
}

export function njConsumptionAdvisoryDetail(props: Props): string {
  const site = text(props.SITETYPE);
  return join([
    'State fish consumption health advisory — not a fishing spot',
    site ? `Site type: ${site}` : '',
    'Check current fish consumption advisories before eating fish from here',
  ], ' · ');
}

export function ctLaunchKind(props: Props): 'boat_launch' | 'fishing_access' {
  const launchType = text(props.LAUNCHTYPE).toLowerCase();
  return launchType.includes('trailered') || launchType.includes('ramp') ? 'boat_launch' : 'fishing_access';
}

export function ctLaunchDetail(props: Props): string {
  return join([
    text(props.LAUNCHTYPE) ? `Launch type: ${text(props.LAUNCHTYPE)}` : '',
  ], ' · ');
}

export function ctStockedStreamDetail(props: Props): string {
  const stocked = epochMsToUsDate(props.STOCKING_TABLE_STOCKDATE);
  const mgt = text(props.STOCKING_TABLE_MGT);
  return join([
    stocked ? `Last stocked ${stocked} (per DEEP data)` : 'Active trout stocking site (date not in this record)',
    mgt && !/^no special/i.test(mgt) ? mgt : '',
  ], ' · ');
}

export function ctStockedLakeDetail(props: Props): string {
  const mgt = text(props.STOCKING_TABLE_MGT);
  const stocked = epochMsToUsDate(props.STOCKING_TABLE_STOCKDATE);
  return join([
    stocked ? `Last stocked ${stocked} (per DEEP data)` : 'Active trout stocking water',
    mgt && !/^no special/i.test(mgt) ? mgt : '',
  ], ' · ');
}

/** Longer CT FMA text only when it looks like a real rule, not a label. */
export function ctFmaRegulation(props: Props): string {
  const comment = text(props.COMMENT);
  const mgmt = text(props.MGMT_AREA);
  const fish = text(props.FISH_TYPE);
  const bits = [
    comment && comment.length > 8 && !/^bass management/i.test(comment) ? comment : '',
    mgmt && /catch|release|slot|limit|closed|fly|bait|trophy/i.test(mgmt) ? mgmt : '',
  ].filter(Boolean);
  if (!bits.length) return '';
  const prefix = fish ? `${fish}: ` : '';
  return `${prefix}${bits.join(' · ')} Check current regs.`;
}

export function ctFmaDetail(props: Props): string {
  const fish = text(props.FISH_TYPE);
  const mgmt = text(props.MGMT_AREA);
  return join([
    fish ? `Fisheries management: ${fish}` : 'Fisheries management area',
    mgmt && mgmt !== fish ? mgmt : '',
  ], ' · ');
}

export function ctCoastalDetail(props: Props): string {
  const fee = text(props.Fee);
  return join([
    text(props.Town) ? `${text(props.Town)}, CT` : '',
    fee && !/^no$/i.test(fee) && fee !== '0' ? 'Fee may apply' : '',
    text(props.Directions) ? 'Directions on official site' : '',
  ], ' · ');
}

export function ctEnhancedFishingDetail(props: Props): string {
  const owner = text(props.Owner);
  const county = text(props.County);
  return join([
    'CT DEEP enhanced fishing opportunity list',
    owner ? `Owner: ${owner}` : '',
    county ? `${county} County` : '',
  ], ' · ');
}

export function riAccessKind(props: Props): 'boat_launch' | 'fishing_pier' | 'fishing_access' {
  const type = text(props.TYPE).toLowerCase();
  if (type.includes('pier') || type.includes('platform')) return 'fishing_pier';
  if (type.includes('ramp') || type.includes('launch') || type.includes('smallcraft')) return 'boat_launch';
  return 'fishing_access';
}

export function riAccessDetail(props: Props): string {
  const waterType = text(props.Wat_Ttp);
  const ramp = text(props.RMP_CNS);
  const rampCond = text(props.RMP_CND);
  const parking = text(props.PARK);
  return join([
    waterType ? `${waterType} water` : '',
    ramp && !/^n\/a$/i.test(ramp) ? `Ramp: ${ramp}` : '',
    rampCond && !/^n\/a$/i.test(rampCond) ? `Ramp condition: ${rampCond}` : '',
    parking ? `Parking: ${parking}` : '',
  ], ' · ');
}

export function riCrmcDetail(props: Props): string {
  const town = text(props.Town);
  const access = text(props.Means_of_A);
  const coastal = text(props.Coastal_Fe);
  return join([
    town ? `${town}, RI` : '',
    access ? `Shore access: ${access}` : 'CRMC public shoreline access',
    coastal ? coastal : '',
  ], ' · ');
}

export function riStockingPointDetail(props: Props): string {
  const stk = text(props.STK20);
  return join([
    'RI DEM trout stocking location',
    stk ? `Stocking class: ${stk}` : '',
  ], ' · ');
}

export function riStockedStreamDetail(props: Props): string {
  const trout = text(props.Trout);
  const desc = text(props.WBDesc);
  return join([
    'RI DEM trout-stocked river',
    trout ? `Trout: ${trout}` : '',
    desc && desc.length < 80 ? desc : '',
  ], ' · ');
}

export function riStockedLakeDetail(props: Props): string {
  const trout = text(props.Trout_Stk);
  const acres = num(props.ACRES);
  const ramp = text(props.BoatRamp);
  return join([
    'RI DEM trout-stocked lake or pond',
    trout ? `Stocking: ${trout}` : '',
    acres ? `About ${acres.toLocaleString('en-US')} acres` : '',
    ramp && !/^no$/i.test(ramp) ? 'Boat ramp on waterbody' : '',
  ], ' · ');
}

export function meLaunchDetail(props: Props): string {
  const ramp = text(props.TYPERAMP);
  const tide = text(props.TIDE_COMBO);
  const owner = text(props.OWNSHIP);
  const town = text(props.MCD);
  const ada = text(props.ADA);
  return join([
    town ? `${town}, ME` : '',
    owner ? `Owner: ${owner}` : '',
    ramp ? `Ramp: ${ramp}` : '',
    tide ? `Tide: ${tide}` : '',
    ada && /^y/i.test(ada) ? 'ADA accessible' : '',
  ], ' · ');
}

export function meHeritageDetail(props: Props): string {
  const species = text(props.Heritage_Fish);
  const stocked = text(props.Last_Year_Stocked);
  return join([
    'Maine Heritage Fish Water',
    species ? `Heritage species code: ${species}` : '',
    stocked && !/^nrs$/i.test(stocked) ? `Last stocked: ${stocked}` : 'Not recently stocked (per MDIFW data)',
  ], ' · ');
}

export function meCoastalDetail(props: Props): string {
  const fishing = text(props.fishing_rec);
  return join([
    text(props.TOWN) ? `${text(props.TOWN)}, ME` : '',
    fishing ? 'Fishing listed on official access site' : 'Maine coastal public access',
  ], ' · ');
}

export function mePfasAdvisoryDetail(props: Props): string {
  const desc = text(props.AreaDescription);
  const short = desc.length > 160 ? `${desc.slice(0, 157)}…` : desc;
  return join([
    'PFAS fish consumption health advisory — not a fishing spot',
    'Do not eat fish from this area (per Maine CDC / MDIFW)',
    short ? short : '',
    'Check current fish consumption advisories before eating fish',
  ], ' · ');
}
