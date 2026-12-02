export const SOURCE_TABS = [
  { id: 'weather', label: 'Weather' },
  { id: 'fishing', label: 'Fishing' },
  { id: 'maps', label: 'Maps' },
  { id: 'peak-finder', label: 'Peak Finder' },
] as const;

export type SourceTabId = (typeof SOURCE_TABS)[number]['id'];

/** The tab named in `?tab=`; anything else opens Weather. */
export function sourceTabOf(value: string | string[] | undefined): SourceTabId {
  const raw = Array.isArray(value) ? value[0] : value;
  return SOURCE_TABS.find((tab) => tab.id === raw)?.id ?? 'weather';
}
