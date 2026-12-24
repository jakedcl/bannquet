import pairsFile from '../../config/mountains/list-pairs.json';
import { buildCatalogMemory } from '@/lib/catalog/build-memory';
import { loadChallengesFromFiles } from '@/lib/catalog/import/challenges-from-files';
import { buildMountainsFromFiles } from '@/lib/catalog/import/mountains-from-files';
import { setPeakPairingCatalog } from '@/lib/catalog/paired-peak-command';
import { catalogToCommandItemsDeduped } from '@/lib/catalog/tide-command';
import { findWebcamInFiles } from '@/lib/mountain-weather/webcams-from-files';
import type { MapHubSearchItem } from '@/lib/maps/map-hub-search';
import { hubGroupToCommandCategory, type CommandSearchItem } from '@/lib/command-search';

type PairsFile = { pairs: Array<{ peak: string; place: string }> };

/** Offline test helper only. Runtime Cmd+K pairing reads Postgres. */
function pairingFromFiles() {
  const listShortsByPlaceId: Record<string, string[]> = {};
  for (const mountain of buildMountainsFromFiles()) {
    if (mountain.peaks.length === 0) continue;
    listShortsByPlaceId[mountain.id] = [
      ...new Set(mountain.peaks.map((peak) => peak.listShort).filter(Boolean)),
    ];
  }
  return {
    peakToPlace: Object.fromEntries((pairsFile as PairsFile).pairs.map((pair) => [pair.peak, pair.place])),
    listShortById: Object.fromEntries(loadChallengesFromFiles().map((challenge) => [challenge.id, challenge.short])),
    listShortsByPlaceId,
  };
}

const GAUGE_HREF = /^\/fishing\/\d+$/;

export function hubRowToCommand(row: MapHubSearchItem): CommandSearchItem | null {
  const category = hubGroupToCommandCategory(row.group);
  if (!category) return null;
  if (row.group === 'freshwater' && row.href && !GAUGE_HREF.test(row.href)) return null;
  const href = row.href?.startsWith('/') ? row.href : null;
  if (!href && category !== 'community') return null;

  let imageUrl: string | null = null;
  if (row.group === 'weather_webcam') {
    imageUrl = findWebcamInFiles(row.id)?.stillUrl ?? null;
  }

  return {
    id: `hub:${row.group}:${row.id}`,
    title: row.title,
    subtitle: row.subtitle,
    category,
    href: href ?? row.mapHref ?? '/map',
    mapHref: row.mapHref,
    imageUrl,
  };
}

/** Local catalogs only — no network, database, or live USGS/NWS geometry work. */
export function buildCommandSearchStaticCatalog(): CommandSearchItem[] {
  setPeakPairingCatalog(pairingFromFiles());
  return catalogToCommandItemsDeduped(buildCatalogMemory());
}