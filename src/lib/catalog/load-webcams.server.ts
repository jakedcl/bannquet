import { cache } from 'react';
import { CATALOG_CACHE_VERSION } from '@/lib/catalog/wrap-request-cache';
import { unstable_cache } from 'next/cache';
import { asc } from 'drizzle-orm';
import { catalogWebcams } from '@/db/schema';
import { getDb } from '@/db';
import { catalogUsesDirectPostgresReads, memoCatalogDirectRead } from '@/lib/catalog/direct-postgres';
import { CatalogUnavailableError } from '@/lib/catalog/load';
import type { WebcamDef } from '@/lib/mountain-weather/webcam-def';

export { webcamRowFromDef } from '@/lib/catalog/load-webcams';

async function readWebcamsFromPostgres(): Promise<WebcamDef[]> {
  const db = getDb();
  const rows = await db.select().from(catalogWebcams).orderBy(asc(catalogWebcams.id));
  if (rows.length === 0) {
    throw new CatalogUnavailableError(
      'catalog_webcams is empty. Run catalog import once on this database before deploy.',
    );
  }
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    operator: row.operator,
    hostCredit: row.hostCredit,
    terms: row.terms as WebcamDef['terms'],
    termsNote: row.termsNote,
    presentation: row.presentation as WebcamDef['presentation'],
    viewUrl: row.viewUrl,
    embedUrl: row.embedUrl,
    stillUrl: row.stillUrl,
    stillCredit: row.stillCredit,
    sourceId: row.sourceId,
    kind: row.kind as WebcamDef['kind'],
    state: row.state,
    elevationFt: row.elevationFt,
    about: row.about,
    lat: row.lat,
    lon: row.lng,
    placeIds: row.placeIds ?? [],
    excludePlaceIds: row.excludePlaceIds ?? [],
    stationIds: row.stationIds ?? [],
    dynamic: row.dynamic,
    catalogOnly: row.catalogOnly || undefined,
    onDemand: row.onDemand || undefined,
  }));
}

const loadWebcamCatalogCrossRequest = unstable_cache(
  readWebcamsFromPostgres,
  ['catalog-webcams-v1', CATALOG_CACHE_VERSION],
  { revalidate: 3600, tags: ['catalog'] },
);

async function loadWebcamCatalog(): Promise<WebcamDef[]> {
  if (catalogUsesDirectPostgresReads()) {
    return memoCatalogDirectRead('webcam-catalog', readWebcamsFromPostgres);
  }
  return loadWebcamCatalogCrossRequest();
}

/** All webcams from Postgres, cached across requests. */
export const webcamCatalog = cache(loadWebcamCatalog);

export async function findWebcamInCatalog(id: string): Promise<WebcamDef | null> {
  const all = await webcamCatalog();
  return all.find((row) => row.id === id) ?? null;
}