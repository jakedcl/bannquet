import pairsFile from '../../../config/mountains/list-pairs.json';
import { challengeListShortsForPlaceId } from '@/lib/maps/challenge-peaks-place-labels';
import { loadChallengesFromFiles } from '@/lib/catalog/import/challenges-from-files';
import type { CatalogItem } from '@/lib/catalog/types';
import type { CommandSearchItem } from '@/lib/command-search';
import { catalogItemToCommand } from '@/lib/catalog/to-command';

type PairsFile = { pairs: Array<{ peak: string; place: string }> };

const PEAK_TO_PLACE = new Map((pairsFile as PairsFile).pairs.map((pair) => [pair.peak, pair.place]));

const LIST_SHORT_BY_ID = new Map(loadChallengesFromFiles().map((challenge) => [challenge.id, challenge.short]));

function mountainPlaceId(item: CatalogItem): string {
  return item.slug ?? item.id.replace(/^mountain:/, '');
}

export function catalogPeakShouldSkipForSearch(
  item: CatalogItem,
  mountainsByPlaceId: ReadonlyMap<string, CatalogItem>,
  mountainHrefSet: ReadonlySet<string>,
): boolean {
  if (item.kind !== 'peak' || !item.slug) return false;
  const pairedPlace = PEAK_TO_PLACE.get(item.slug);
  if (pairedPlace && mountainsByPlaceId.has(pairedPlace)) return true;
  if (mountainHrefSet.has(item.href)) return true;
  return false;
}

export function buildMountainCatalogIndexes(items: readonly CatalogItem[]) {
  const mountainsByPlaceId = new Map<string, CatalogItem>();
  const mountainHrefSet = new Set<string>();
  for (const item of items) {
    if (item.kind !== 'mountain') continue;
    mountainsByPlaceId.set(mountainPlaceId(item), item);
    mountainHrefSet.add(item.href);
  }
  return { mountainsByPlaceId, mountainHrefSet };
}

export function mountainCommandSearchExtras(item: CatalogItem): string[] {
  const extras: string[] = [];
  const slugs = Array.isArray(item.meta.peakSlugs) ? (item.meta.peakSlugs as string[]) : [];
  for (const slug of slugs) {
    extras.push(slug);
    const listId = slug.split('_')[0];
    if (listId) {
      extras.push(listId);
      const short = LIST_SHORT_BY_ID.get(listId);
      if (short) extras.push(short);
    }
  }
  for (const tag of item.tags) {
    extras.push(tag);
    const short = LIST_SHORT_BY_ID.get(tag);
    if (short) extras.push(short);
  }
  return [...new Set(extras)];
}

export function enrichMountainCommand(item: CatalogItem, command: CommandSearchItem): CommandSearchItem {
  const placeId = mountainPlaceId(item);
  const listShorts = challengeListShortsForPlaceId(placeId);
  let subtitle = command.subtitle;
  if (listShorts.length > 0 && subtitle) {
    const missing = listShorts.filter((short) => !subtitle!.toLowerCase().includes(short.toLowerCase()));
    if (missing.length > 0) subtitle = `${subtitle} · ${missing.join(' · ')}`;
  } else if (listShorts.length > 0) {
    subtitle = listShorts.join(' · ');
  }
  const searchExtras = mountainCommandSearchExtras(item);
  return searchExtras.length > 0 || subtitle !== command.subtitle
    ? { ...command, subtitle, searchExtras: searchExtras.length > 0 ? searchExtras : undefined }
    : command;
}

export function catalogItemToMountainCommand(item: CatalogItem): CommandSearchItem | null {
  const command = catalogItemToCommand(item);
  if (!command) return null;
  return enrichMountainCommand(item, command);
}