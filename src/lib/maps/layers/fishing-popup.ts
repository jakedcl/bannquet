import type { FishingGisKind } from '@/lib/fishing/fishing-gis-types';
import { fishingGisBannquetLink } from '@/lib/fishing/fishing-gis-bannquet-link';
import { fishingSourceMeta } from '@/lib/fishing/fishing-source-meta';

export const GIS_KIND_LABELS: Record<FishingGisKind, string> = {
  trout_stream: 'Trout stream',
  special_regulation: 'Special fishing regulations',
  special_regulation_lake: 'Special regulation lake/pond',
  restricted_stream: 'Restricted stream',
  restricted_lake: 'Restricted lake/pond',
  pfr_access: 'Public fishing rights',
  streambank_fishing: 'Streambank fishing parcel',
  wild_trout: 'Wild trout water',
  boat_launch: 'Boat launch',
  fishing_pier: 'Fishing pier / platform',
  fishing_access: 'Fishing / boat access',
  dec_parking: 'Parking area',
  stocked_stream: 'Stocked stream',
  stocked_lake: 'Stocked lake',
  kids_pond: 'Kids fishing pond',
  family_fishing: 'Family-friendly fishing site',
  fishing_facility: 'Fish & wildlife facility',
  lake_guide: 'Lake or pond (fishing guide)',
  stocked_water: 'Stocked water (already stocked)',
  stocking_planned: 'Planned stocking (not yet stocked)',
  wild_trout_stream: 'Wild trout stream',
  trout_reproduction: 'Wild trout reproduce here',
  best_fishing_stream: 'Best Fishing Waters (state list)',
  best_fishing_lake: 'Best Fishing Waters (state list)',
  coastal_access: 'Coastal / saltwater access',
  fish_consumption_advisory: 'Fish consumption health advisory',
  ocean_fishing_area: 'Ocean prime fishing area',
  artificial_reef: 'Artificial reef',
  tide_station: 'NOAA tide station',
  harbor_met: 'NY Harbor PORTS meteorology (measured)',
  harbor_water_level: 'Observed vs predicted water level (MLLW)',
  usgs_flow: 'USGS river flow (extra gage)',
};

export const FISHING_PLANNING_DISCLAIMER = 'Planning use only. Do not trespass.';

type Line = { text: string; className: string };

export type FishingGisPopupModel = {
  title: string;
  lines: Line[];
  link: { href: string; label: string } | null;
  siteLink: { href: string; label: string } | null;
  disclaimer: string;
};

function kindLabel(kind: string | undefined): string {
  if (!kind) return '';
  return GIS_KIND_LABELS[kind as FishingGisKind] ?? kind;
}

/** Plain-data popup content for a Fishing GIS feature, in the order the map shows it. */
export function fishingGisPopupModel(
  properties: Record<string, string | undefined>,
  featureId?: string,
): FishingGisPopupModel {
  const name = (properties.name ?? '').trim();
  const water = (properties.water ?? '').trim();
  const label = kindLabel(properties.kind);
  const title = name || water || label || 'Site';

  const lines: Line[] = [];
  if (label) lines.push({ text: label, className: 'text-ink-2' });
  if (water && water !== name) lines.push({ text: water, className: 'text-caption text-ink-2' });
  if (properties.detail) lines.push({ text: properties.detail, className: 'text-caption text-ink-2' });
  if (properties.regulation) {
    lines.push({ text: `Regs (check current): ${properties.regulation}`, className: 'text-caption text-ink-2' });
  }

  if (properties.sourceNote) lines.push({ text: `Source: ${properties.sourceNote}`, className: 'text-caption text-ink-2' });

  const meta = fishingSourceMeta(properties.source ?? '');
  const officialHref = (properties.href || meta?.infoUrl || '').trim();
  const siteLink = fishingGisBannquetLink(properties, featureId);
  return {
    title,
    lines,
    link: officialHref ? { href: officialHref, label: 'Official source' } : null,
    siteLink,
    disclaimer: FISHING_PLANNING_DISCLAIMER,
  };
}

function appendLink(root: HTMLElement, href: string, label: string) {
  const link = document.createElement('a');
  link.href = href;
  if (href.startsWith('http')) {
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  }
  link.className = 'block font-bold underline';
  link.textContent = label;
  root.append(link);
}

/** One popup for every state's GIS features. */
export function buildFishingGisPopup(
  properties: Record<string, string | undefined>,
  featureId?: string,
): HTMLElement {
  const model = fishingGisPopupModel(properties, featureId);
  const root = document.createElement('div');
  root.className = 'space-y-1 text-sm';

  const add = (text: string, className: string) => {
    const node = document.createElement('p');
    node.className = className;
    node.textContent = text;
    root.append(node);
  };

  add(model.title, 'pr-6 font-bold');
  for (const line of model.lines) add(line.text, line.className);
  if (model.siteLink) appendLink(root, model.siteLink.href, model.siteLink.label);
  if (model.link) appendLink(root, model.link.href, model.link.label);
  add(model.disclaimer, 'text-caption text-ink-2');
  return root;
}
