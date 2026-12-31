import type { MountainPlace } from '@/lib/mountain-weather/places';
import { catalogLinksForPlace, type MoreSourceEntry } from '@/lib/mountain-weather/more-sources';
import { isRawDataHref } from '@/lib/mountain-weather/nws-product-page';
import { placeSnowMoreResourceLinks } from '@/lib/mountain-weather/snow-more-resource-links';
import type { PlaceSnowData } from '@/lib/mountain-weather/snow-types';
import type { MountainStateCode } from '@/lib/mountain-weather/slugs';

export type PlaceAlsoSeeLink = { href: string; label: string };

export type PlaceLinkBuckets = {
  forecastAlsoSee: PlaceAlsoSeeLink[];
  /** Snow references, under their own heading in More links. */
  snowLinks: PlaceAlsoSeeLink[];
  moreLinks: PlaceAlsoSeeLink[];
};

// The snow card already lists the office's storm totals (pns); the rest are developer or how-to pages.
const CUT_IDS = new Set(['iem-coop', 'ncei', 'pns', 'usno-api-docs', 'prob-snow-howto']);

function isCut(entry: MoreSourceEntry): boolean {
  if (CUT_IDS.has(entry.id)) return true;
  // Raw JSON, XML and file downloads are no use to a reader.
  if (isRawDataHref(entry.href)) return true;
  if (/^zfp-/.test(entry.id)) return true;
  if (/^sft-/.test(entry.id)) return true;
  if (/^hyd-/.test(entry.id)) return true;
  return false;
}

function isForecastAlsoSee(entry: MoreSourceEntry): boolean {
  if (entry.id === 'mapclick') return true;
  if (entry.id === 'pfm' || entry.id === 'fwf' || entry.id === 'cpc' || entry.id === 'spc') return true;
  if (/^afd-/.test(entry.id)) return true;
  if (/^ghwo-/.test(entry.id)) return true;
  if (/^winter-hub-/.test(entry.id)) return true;
  if (/^mountain-viewer-/.test(entry.id)) return true;
  return false;
}

function isSnowLink(entry: MoreSourceEntry): boolean {
  if (entry.id === 'nohrsc-map' || entry.id === 'nohrsc-stations' || entry.id === 'nerfc-snow') return true;
  if (entry.id === 'wpc-snow-prob' || entry.id === 'wpc-snow-prob-d47' || entry.id === 'wpc-wssi') return true;
  if (entry.id === 'nysac' || entry.id === 'ny-dec-adk' || entry.id === 'ny-dec-cats') return true;
  if (/^rec-/.test(entry.id) && entry.scope === 'place') return false;
  return false;
}

// The live station cards already show these readings and name their source.
function isLiveDuplicate(entry: MoreSourceEntry): boolean {
  if (entry.id === 'cocorahs') return true;
  if (entry.id === 'nys-mesonet' || entry.id === 'mwobs-mesonet') return true;
  return false;
}

function dedupe(links: PlaceAlsoSeeLink[]): PlaceAlsoSeeLink[] {
  const seen = new Set<string>();
  const out: PlaceAlsoSeeLink[] = [];
  for (const link of links) {
    if (seen.has(link.href)) continue;
    seen.add(link.href);
    out.push(link);
  }
  return out;
}

export function placeLinkBuckets(
  stateCode: MountainStateCode,
  sectionId: string,
  place: MountainPlace,
  snowData: PlaceSnowData | null,
  landLinks: PlaceAlsoSeeLink[],
): PlaceLinkBuckets {
  const forecastAlsoSee: PlaceAlsoSeeLink[] = [];
  const snowLinks: PlaceAlsoSeeLink[] = [];
  const moreLinks: PlaceAlsoSeeLink[] = [...landLinks];

  if (snowData) {
    for (const link of placeSnowMoreResourceLinks(snowData)) {
      if (link.label === 'CoCoRaHS') continue;
      snowLinks.push({ href: link.href, label: link.label });
    }
  }

  const assignedHrefs = new Set<string>();

  for (const entry of catalogLinksForPlace(stateCode, sectionId, place)) {
    if (isCut(entry) || entry.mode === 'ui') continue;
    // The snow data already links this index for the place's own office.
    if (snowData && entry.id === 'wpc-wssi') continue;
    const link = { href: entry.href, label: entry.label };
    if (isForecastAlsoSee(entry)) {
      forecastAlsoSee.push(link);
      assignedHrefs.add(link.href);
      continue;
    }
    if (isSnowLink(entry)) {
      snowLinks.push(link);
      assignedHrefs.add(link.href);
      continue;
    }
    if (isLiveDuplicate(entry)) continue;
    if (!assignedHrefs.has(link.href)) moreLinks.push(link);
  }

  return {
    forecastAlsoSee: dedupe(forecastAlsoSee),
    snowLinks: dedupe(snowLinks),
    moreLinks: dedupe(moreLinks),
  };
}