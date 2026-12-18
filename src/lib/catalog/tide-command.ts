import { COOPS_NE_TIDE_CATALOG } from '@/lib/fishing/coops-tide-catalog';
import { flagshipBySlug, stationFromParam } from '@/lib/fishing/saltwater-place';
import type { CatalogItem } from '@/lib/catalog/types';
import type { CommandSearchItem } from '@/lib/command-search';
import { catalogItemToCommand } from '@/lib/catalog/to-command';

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

/** One Cmd+K row per NOAA tide station; subtitle distinguishes prediction vs live. */
export function catalogToCommandItemsDeduped(items: readonly CatalogItem[]): CommandSearchItem[] {
  const tides = new Map<string, TidePick>();
  const out: CommandSearchItem[] = [];
  const seen = new Set<string>();

  for (const item of items) {
    if (item.kind === 'tide_station') {
      const canon = tideStationCanonId(item.href, item.sourceId);
      if (!canon) continue;
      const command = catalogItemToCommand(item);
      if (!command) continue;
      command.subtitle = tideStationSubtitle(item);
      if (!hrefUsesNumericId(command.href)) {
        command.href = `/fishing/saltwater/station/${canon}`;
      }
      const pick: TidePick = { item, command };
      const existing = tides.get(canon);
      if (!existing || preferTide(pick, existing)) tides.set(canon, pick);
      continue;
    }

    const row = catalogItemToCommand(item);
    if (!row) continue;
    const key = `${row.category}:${row.href}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(row);
  }

  for (const { command } of tides.values()) out.push(command);
  return out;
}