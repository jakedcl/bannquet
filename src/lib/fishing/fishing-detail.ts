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
