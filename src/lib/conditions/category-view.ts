/** Views for Conditions category index pages (Mountains, Freshwater, Saltwater). */

export type MountainsCategoryView = 'peaks' | 'stations' | 'cameras' | 'map';
export type FreshwaterCategoryView = 'spots' | 'gauges' | 'map';
export type SaltwaterCategoryView = 'spots' | 'tides' | 'map';

function firstParam(raw: string | string[] | undefined): string | undefined {
  return Array.isArray(raw) ? raw[0] : raw;
}

/** Default is peaks; `?view=list` stays valid from the List | Map era. */
export function parseMountainsCategoryView(raw: string | string[] | undefined): MountainsCategoryView {
  const value = firstParam(raw);
  if (value === 'map') return 'map';
  if (value === 'stations') return 'stations';
  if (value === 'cameras') return 'cameras';
  if (value === 'list' || value === 'peaks' || !value) return 'peaks';
  return 'peaks';
}

export function parseFreshwaterCategoryView(raw: string | string[] | undefined): FreshwaterCategoryView {
  const value = firstParam(raw);
  if (value === 'map') return 'map';
  if (value === 'gauges') return 'gauges';
  return 'spots';
}

export function parseSaltwaterCategoryView(raw: string | string[] | undefined): SaltwaterCategoryView {
  const value = firstParam(raw);
  if (value === 'map') return 'map';
  if (value === 'tides') return 'tides';
  return 'spots';
}

export function mountainsViewInQuery(view: MountainsCategoryView): Record<string, string> {
  return view === 'peaks' ? {} : { view };
}

export function freshwaterViewInQuery(view: FreshwaterCategoryView): Record<string, string> {
  return view === 'spots' ? {} : { view };
}

export function saltwaterViewInQuery(view: SaltwaterCategoryView): Record<string, string> {
  return view === 'spots' ? {} : { view };
}