import type { CatalogItem } from '@/lib/catalog/types';
import type { CommandSearchItem } from '@/lib/command-search';
import { catalogItemToCommand } from '@/lib/catalog/to-command';

export type PeakPairingCatalog = {
  peakToPlace: Record<string, string>;
  listShortById: Record<string, string>;
  listShortsByPlaceId: Record<string, string[]>;
};

const EMPTY_PAIRING: PeakPairingCatalog = {
  peakToPlace: {},
  listShortById: {},
  listShortsByPlaceId: {},
};

let pairing: PeakPairingCatalog = EMPTY_PAIRING;

export function setPeakPairingCatalog(next: PeakPairingCatalog | null): void {
  pairing = next ?? EMPTY_PAIRING;
}

export function getPeakPairingCatalog(): PeakPairingCatalog {
  return pairing;
}

function mountainPlaceId(item: CatalogItem): string {
  return item.slug ?? item.id.replace(/^mountain:/, '');
}

export function catalogPeakShouldSkipForSearch(
  item: CatalogItem,
  mountainsByPlaceId: ReadonlyMap<string, CatalogItem>,
  mountainHrefSet: ReadonlySet<string>,
): boolean {
  if (item.kind !== 'peak' || !item.slug) return false;
  const pairedPlace = pairing.peakToPlace[item.slug];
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
      const short = pairing.listShortById[listId];
      if (short) extras.push(short);
    }
  }
  for (const tag of item.tags) {
    extras.push(tag);
    const short = pairing.listShortById[tag];
    if (short) extras.push(short);
  }
  return [...new Set(extras)];
}

export function enrichMountainCommand(item: CatalogItem, command: CommandSearchItem): CommandSearchItem {
  const placeId = mountainPlaceId(item);
  const listShorts = pairing.listShortsByPlaceId[placeId] ?? [];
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
