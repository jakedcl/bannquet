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
