import type { ExtremeStat } from '@/lib/weather-extremes';

export type ExtremeTileKind = 'warmest' | 'coldest' | 'windiest' | 'snow';

/** At most four tiles. Snow is the deeper of the live sensor and the once-a-day report; its own age shows which. */
export function extremeTiles(stats: ExtremeStat[]): { kind: ExtremeTileKind; stat: ExtremeStat }[] {
  const find = (label: string) => stats.find((stat) => stat.label === label);
  const inches = (stat: ExtremeStat) => Number.parseFloat(stat.value) || 0;
  const [snow] = [find('DEEPEST SNOW'), find('DEEPEST SNOW, DAILY REPORT')]
    .filter((stat) => stat !== undefined)
    .sort((a, b) => inches(b) - inches(a));
  const picks: [ExtremeTileKind, ExtremeStat | undefined][] = [
    ['warmest', find('HIGHEST TEMP')],
    ['coldest', find('LOWEST TEMP')],
    ['windiest', find('HIGHEST WIND')],
    ['snow', snow],
  ];
  return picks.flatMap(([kind, stat]) => (stat ? [{ kind, stat }] : []));
}
