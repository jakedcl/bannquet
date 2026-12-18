import 'server-only';
import { cache } from 'react';
import { catalogWebcams } from '@/db/schema';
import { getDb } from '@/db';
import { memoCatalogDirectRead } from '@/lib/catalog/direct-postgres';
import { CatalogUnavailableError } from '@/lib/catalog/load';
import type { WebcamDef } from '@/lib/mountain-weather/webcam-def';

export { webcamRowFromDef } from '@/lib/catalog/load-webcams';

async function readWebcamsFromPostgres(): Promise<WebcamDef[]> {
  const db = getDb();
  const rows = await db.select().from(catalogWebcams).orderBy(catalogWebcams.id);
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

/** All webcams from Postgres (cached per request; memoized in direct test mode). */
export const webcamCatalog = cache(async (): Promise<WebcamDef[]> => {
  return memoCatalogDirectRead('webcam-catalog', readWebcamsFromPostgres);
});

export async function findWebcamInCatalog(id: string): Promise<WebcamDef | null> {
  const all = await webcamCatalog();
  return all.find((row) => row.id === id) ?? null;
}