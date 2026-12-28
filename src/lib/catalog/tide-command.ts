import { COOPS_NE_TIDE_CATALOG } from '@/lib/fishing/coops-tide-catalog';
import { flagshipBySlug, stationFromParam } from '@/lib/fishing/saltwater-place';
import type { CatalogItem } from '@/lib/catalog/types';
import type { CommandSearchItem } from '@/lib/command-search';
import { catalogItemToCommand } from '@/lib/catalog/to-command';
import {
  buildMountainCatalogIndexes,
  catalogItemToMountainCommand,
  catalogPeakShouldSkipForSearch,
} from '@/lib/catalog/paired-peak-command';

const COOPS_BY_ID = new Map(COOPS_NE_TIDE_CATALOG.map((station) => [station.id, station]));

export function tideStationCanonId(href: string, sourceId: string | null): string | null {
  const match = href.match(/^\/fishing\/saltwater\/station\/(.+)$/);
  if (!match) return null;
  const param = decodeURIComponent(match[1]!);
  if (/^\d+$/.test(param)) return param;
  const fromParam = stationFromParam(param);
  if (fromParam) return fromParam.id;
  const flagship = flagshipBySlug(param);
  if (flagship) return flagship.id;
  if (sourceId && /^\d+$/.test(sourceId)) return sourceId;
  return null;
}

export function tideStationSubtitle(item: CatalogItem): string {
  const meta = item.meta as { predictionOnly?: boolean; live?: readonly string[] } | undefined;
  if (meta?.predictionOnly) return 'NOAA tide prediction point';
  if (meta?.live && meta.live.length > 0) return 'NOAA tide station (live)';
  const coops = item.sourceId ? COOPS_BY_ID.get(item.sourceId) : undefined;
  if (coops) return coops.live.length === 0 ? 'NOAA tide prediction point' : 'NOAA tide station (live)';
  return item.region ?? 'Tide station';
}

function hrefUsesNumericId(href: string): boolean {
  const match = href.match(/^\/fishing\/saltwater\/station\/(.+)$/);
  if (!match) return false;
  return /^\d+$/.test(decodeURIComponent(match[1]!));
}

type TidePick = { item: CatalogItem; command: CommandSearchItem };

function preferTide(next: TidePick, current: TidePick): boolean {
  if (hrefUsesNumericId(next.command.href) && !hrefUsesNumericId(current.command.href)) return true;
  if (!hrefUsesNumericId(next.command.href) && hrefUsesNumericId(current.command.href)) return false;
  const nextCoops = next.item.sourceId ? COOPS_BY_ID.get(next.item.sourceId) : undefined;
  const curCoops = current.item.sourceId ? COOPS_BY_ID.get(current.item.sourceId) : undefined;
  const nextLive = (nextCoops?.live.length ?? 0) > 0;
  const curLive = (curCoops?.live.length ?? 0) > 0;
  if (nextLive && !curLive) return true;
  return false;
}

function isRiverPlace(item: CatalogItem): boolean {
  return item.id.startsWith('place:fw-');
}

/** One Cmd+K row per NOAA tide station; subtitle distinguishes prediction vs live. */
export function catalogToCommandItemsDeduped(items: readonly CatalogItem[]): CommandSearchItem[] {
  const { mountainsByPlaceId, mountainHrefSet } = buildMountainCatalogIndexes(items);
  const tides = new Map<string, TidePick>();
  const out: CommandSearchItem[] = [];
  const seen = new Set<string>();
  // A river place shares its page with its lead gauge; search shows the river's name.
  const riverPlaceHrefs = new Set(items.filter(isRiverPlace).map((item) => item.href));

  for (const item of items) {
    if (riverPlaceHrefs.has(item.href) && !isRiverPlace(item)) continue;
    const stationCanon = tideStationCanonId(item.href, item.sourceId);
    if (stationCanon) {
      const command = catalogItemToCommand(item);
      if (!command) continue;
      if (item.kind === 'tide_station') {
        command.subtitle = tideStationSubtitle(item);
        if (!hrefUsesNumericId(command.href)) {
          command.href = `/fishing/saltwater/station/${stationCanon}`;
        }
      }
      const pick: TidePick = { item, command };
      const existing = tides.get(stationCanon);
      if (!existing) {
        tides.set(stationCanon, pick);
      } else if (item.kind === 'tide_station' && existing.item.kind !== 'tide_station') {
        tides.set(stationCanon, pick);
      } else if (item.kind === 'tide_station' && existing.item.kind === 'tide_station' && preferTide(pick, existing)) {
        tides.set(stationCanon, pick);
      }
      continue;
    }

    if (catalogPeakShouldSkipForSearch(item, mountainsByPlaceId, mountainHrefSet)) continue;

    const row =
      item.kind === 'mountain'
        ? catalogItemToMountainCommand(item)
        : catalogItemToCommand(item);
    if (!row) continue;
    const key = `${row.category}:${row.href}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(row);
  }

  for (const { command } of tides.values()) out.push(command);
  return out;
}