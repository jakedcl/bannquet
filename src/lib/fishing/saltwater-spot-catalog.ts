import type { SaltwaterWireRow } from '@/lib/fishing/saltwater-board-query';
import { gisSpotUsesSaltwaterClassificationGate } from '@/lib/fishing/saltwater-spot-gate';

/** Stored on `catalog_entries.meta` so a spot page does not rebuild the live GIS list. */
export const SALTWATER_SALINITY_CLASS_KEY = 'salinityClass';

export type SaltwaterSalinityClass = 'saltwater' | 'freshwater';

export function readSaltwaterSalinityClass(meta: unknown): SaltwaterSalinityClass | null {
  if (!meta || typeof meta !== 'object') return null;
  const value = (meta as { salinityClass?: unknown }).salinityClass;
  if (value === 'saltwater' || value === 'freshwater') return value;
  return null;
}

export function catalogWireFromMeta(id: string, meta: unknown): SaltwaterWireRow | null {
  if (!meta || typeof meta !== 'object') return null;
  const wire = (meta as { wire?: SaltwaterWireRow }).wire;
  if (!wire || wire.id !== id) return null;
  if (typeof wire.lat !== 'number' || typeof wire.lon !== 'number') return null;
  if (!wire.name || !wire.href) return null;
  return wire;
}

/**
 * GIS and shore ids open only when the catalog row stores `salinityClass: "saltwater"`.
 * A missing flag keeps inland and stale rows closed.
 */
export function catalogSaltwaterSpotMayOpen(id: string, meta: unknown): boolean {
  const key = id.trim();
  if (!gisSpotUsesSaltwaterClassificationGate(key)) return true;
  return readSaltwaterSalinityClass(meta) === 'saltwater';
}
