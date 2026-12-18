/**
 * Upsert all webcams from repo JSON into production catalog_webcams + entries/places (no deletes).
 * Usage: PROD_URL=... node scripts/catalog/sync-webcams-to-prod.mjs
 */
import { Client } from 'pg';
import { webcamsFromFiles } from '../../src/lib/mountain-weather/webcams-from-files.ts';
import { webcamRowFromDef } from '../../src/lib/catalog/load-webcams.ts'; // no server-only
import { webcamPagePath } from '../../src/lib/mountain-weather/webcam-links.ts';

const prodUrl = process.env.PROD_URL;
if (!prodUrl) {
  console.error('Set PROD_URL');
  process.exit(1);
}

function mapOpenHref(lat, lng, id) {
  return `/map/weather?lat=${lat}&lng=${lng}&selected=catalog:${encodeURIComponent(id)}`;
}

async function main() {
  const cams = webcamsFromFiles();
  const client = new Client({ connectionString: prodUrl });
  await client.connect();
  const now = new Date();
  let w = 0;
  let p = 0;
  let e = 0;
  try {
    for (const cam of cams) {
      const row = webcamRowFromDef(cam, now);
      const ins = await client.query(
        `insert into catalog_webcams (
          id, name, operator, host_credit, terms, terms_note, presentation, view_url, embed_url, still_url, still_credit,
          source_id, kind, state, elevation_ft, about, lat, lng, place_ids, exclude_place_ids, station_ids,
          dynamic, catalog_only, on_demand, updated_at
        ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25)
        on conflict (id) do update set
          name = excluded.name, operator = excluded.operator, host_credit = excluded.host_credit,
          terms = excluded.terms, terms_note = excluded.terms_note, presentation = excluded.presentation,
          view_url = excluded.view_url, embed_url = excluded.embed_url, still_url = excluded.still_url,
          still_credit = excluded.still_credit, source_id = excluded.source_id, kind = excluded.kind,
          state = excluded.state, elevation_ft = excluded.elevation_ft, about = excluded.about,
          lat = excluded.lat, lng = excluded.lng, place_ids = excluded.place_ids,
          exclude_place_ids = excluded.exclude_place_ids, station_ids = excluded.station_ids,
          dynamic = excluded.dynamic, catalog_only = excluded.catalog_only, on_demand = excluded.on_demand,
          updated_at = excluded.updated_at`,
        [
          row.id,
          row.name,
          row.operator,
          row.hostCredit,
          row.terms,
          row.termsNote,
          row.presentation,
          row.viewUrl,
          row.embedUrl,
          row.stillUrl,
          row.stillCredit,
          row.sourceId,
          row.kind,
          row.state,
          row.elevationFt,
          row.about,
          row.lat,
          row.lng,
          row.placeIds,
          row.excludePlaceIds,
          row.stationIds,
          row.dynamic,
          row.catalogOnly,
          row.onDemand,
          row.updatedAt,
        ],
      );
      if (ins.rowCount) w += 1;

      const placeId = `webcam:${cam.id}`;
      const lat = cam.lat;
      const lng = cam.lon;
      await client.query(
        `insert into catalog_places (id, name, lat, lng, elevation_ft, state, region, terrain, updated_at)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9)
         on conflict (id) do update set name = excluded.name, lat = excluded.lat, lng = excluded.lng,
         elevation_ft = excluded.elevation_ft, region = excluded.region, updated_at = excluded.updated_at`,
        [
          placeId,
          cam.name,
          typeof lat === 'number' ? lat : null,
          typeof lng === 'number' ? lng : null,
          cam.elevationFt,
          cam.state?.toLowerCase() ?? null,
          cam.state || cam.operator,
          'land',
          now,
        ],
      );
      p += 1;

      const href = webcamPagePath(cam.id);
      const mapHref =
        typeof lat === 'number' && typeof lng === 'number' ? mapOpenHref(lat, lng, `webcam:${cam.id}`) : null;
      const entryId = `webcam:${cam.id}`;
      const search = [cam.name, cam.id, cam.state, cam.operator, 'webcam', 'weather'].filter(Boolean).join(' ').toLowerCase();
      await client.query(
        `insert into catalog_entries (id, place_id, kind, slug, name, href, map_href, source_id, tags, meta, search_text, updated_at)
         values ($1,$2,'webcam',$3,$4,$5,$6,$7,$8,$9,$10,$11)
         on conflict (id) do update set name = excluded.name, href = excluded.href, map_href = excluded.map_href,
         meta = excluded.meta, search_text = excluded.search_text, updated_at = excluded.updated_at`,
        [
          entryId,
          placeId,
          cam.id,
          cam.name,
          href,
          mapHref,
          cam.id,
          [],
          JSON.stringify({ catalogOnly: cam.catalogOnly === true, stillUrl: cam.stillUrl }),
          search,
          now,
        ],
      );
      e += 1;
    }
    console.log(`catalog_webcams upserted ${w}, places touched ${p}, entries upserted ${e}, from JSON count ${cams.length}`);
  } finally {
    await client.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});