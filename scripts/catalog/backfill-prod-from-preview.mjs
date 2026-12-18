/**
 * One-off: copy catalog rows present on preview but missing on production (no deletes).
 * Usage: PREVIEW_URL=... PROD_URL=... node scripts/catalog/backfill-prod-from-preview.mjs
 */
import { Client } from 'pg';

const previewUrl = process.env.PREVIEW_URL;
const prodUrl = process.env.PROD_URL;
if (!previewUrl || !prodUrl) {
  console.error('Set PREVIEW_URL and PROD_URL (unpooled Neon connection strings)');
  process.exit(1);
}

async function ids(client, table) {
  const r = await client.query(`select id from ${table} order by id`);
  return new Set(r.rows.map((row) => row.id));
}

async function copyEntries(preview, prod) {
  const previewIds = await ids(preview, 'catalog_entries');
  const prodIds = await ids(prod, 'catalog_entries');
  const missing = [...previewIds].filter((id) => !prodIds.has(id));
  if (missing.length === 0) {
    console.log('catalog_entries: nothing missing');
    return 0;
  }
  const cols = [
    'id',
    'place_id',
    'kind',
    'slug',
    'name',
    'href',
    'map_href',
    'source_id',
    'tags',
    'meta',
    'search_text',
    'updated_at',
  ];
  let n = 0;
  for (const id of missing) {
    const row = await preview.query(
      `select id, place_id, kind, slug, name, href, map_href, source_id, tags, meta, search_text, updated_at from catalog_entries where id = $1`,
      [id],
    );
    if (!row.rows[0]) continue;
    const v = row.rows[0];
    await prod.query(
      `insert into catalog_entries (id, place_id, kind, slug, name, href, map_href, source_id, tags, meta, search_text, updated_at)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) on conflict (id) do nothing`,
      [
        v.id,
        v.place_id,
        v.kind,
        v.slug,
        v.name,
        v.href,
        v.map_href,
        v.source_id,
        v.tags,
        v.meta,
        v.search_text,
        v.updated_at,
      ],
    );
    n += 1;
  }
  console.log(`catalog_entries: inserted ${n} rows (${missing.length} missing ids)`);
  return n;
}

async function copyPlacesForEntries(preview, prod, entryIds) {
  const placeIds = new Set();
  for (const id of entryIds) {
    const r = await preview.query('select place_id from catalog_entries where id = $1', [id]);
    const pid = r.rows[0]?.place_id;
    if (pid) placeIds.add(pid);
  }
  const prodPlaceIds = await ids(prod, 'catalog_places');
  let n = 0;
  for (const pid of placeIds) {
    if (prodPlaceIds.has(pid)) continue;
    const row = await preview.query(
      'select id, name, lat, lng, elevation_ft, state, region, terrain, updated_at from catalog_places where id = $1',
      [pid],
    );
    if (!row.rows[0]) continue;
    const v = row.rows[0];
    await prod.query(
      `insert into catalog_places (id, name, lat, lng, elevation_ft, state, region, terrain, updated_at)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9) on conflict (id) do nothing`,
      [v.id, v.name, v.lat, v.lng, v.elevation_ft, v.state, v.region, v.terrain, v.updated_at],
    );
    n += 1;
  }
  console.log(`catalog_places (for missing entries): inserted ${n} rows`);
  return n;
}

async function main() {
  const preview = new Client({ connectionString: previewUrl });
  const prod = new Client({ connectionString: prodUrl });
  await preview.connect();
  await prod.connect();
  try {
    const previewEntryIds = await ids(preview, 'catalog_entries');
    const prodEntryIds = await ids(prod, 'catalog_entries');
    const missingEntryIds = [...previewEntryIds].filter((id) => !prodEntryIds.has(id));
    console.log(`Missing catalog_entries: ${missingEntryIds.length}`);
    if (missingEntryIds.length) {
      console.log(
        'By kind:',
        Object.fromEntries(
          (
            await preview.query(
              `select kind, count(*)::int as n from catalog_entries where id = any($1::text[]) group by kind order by kind`,
              [missingEntryIds],
            )
          ).rows.map((r) => [r.kind, r.n]),
        ),
      );
    }
    await copyPlacesForEntries(preview, prod, missingEntryIds);
    await copyEntries(preview, prod);
  } finally {
    await preview.end();
    await prod.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});