/**
 * One-off helper: build drizzle/meta/0037_snapshot.json from 0036 after catalog normalization.
 * Run once when 0037_catalog_core.sql is authored by hand.
 */
import fs from 'node:fs';
import { randomUUID } from 'node:crypto';

const prev = JSON.parse(fs.readFileSync('drizzle/meta/0036_snapshot.json', 'utf8'));
delete prev.tables['public.catalog_items'];

const emptyMeta = {
  foreignKeys: {},
  compositePrimaryKeys: {},
  uniqueConstraints: {},
  policies: {},
  checkConstraints: {},
  isRLSEnabled: false,
};

prev.tables['public.catalog_places'] = {
  name: 'catalog_places',
  schema: '',
  columns: {
    id: { name: 'id', type: 'text', primaryKey: true, notNull: true },
    name: { name: 'name', type: 'text', primaryKey: false, notNull: true },
    lat: { name: 'lat', type: 'double precision', primaryKey: false, notNull: false },
    lng: { name: 'lng', type: 'double precision', primaryKey: false, notNull: false },
    elevation_ft: { name: 'elevation_ft', type: 'integer', primaryKey: false, notNull: false },
    state: { name: 'state', type: 'text', primaryKey: false, notNull: false },
    region: { name: 'region', type: 'text', primaryKey: false, notNull: false },
    terrain: { name: 'terrain', type: 'text', primaryKey: false, notNull: false },
    updated_at: { name: 'updated_at', type: 'timestamp with time zone', primaryKey: false, notNull: true, default: 'now()' },
  },
  indexes: {
    catalog_places_state_idx: {
      name: 'catalog_places_state_idx',
      columns: [{ expression: 'state', isExpression: false, asc: true, nulls: 'last' }],
      isUnique: false,
      concurrently: false,
      method: 'btree',
      with: {},
    },
    catalog_places_name_idx: {
      name: 'catalog_places_name_idx',
      columns: [{ expression: 'name', isExpression: false, asc: true, nulls: 'last' }],
      isUnique: false,
      concurrently: false,
      method: 'btree',
      with: {},
    },
  },
  ...emptyMeta,
};

prev.tables['public.catalog_entries'] = {
  name: 'catalog_entries',
  schema: '',
  columns: {
    id: { name: 'id', type: 'text', primaryKey: true, notNull: true },
    place_id: { name: 'place_id', type: 'text', primaryKey: false, notNull: false },
    kind: { name: 'kind', type: 'text', primaryKey: false, notNull: true },
    slug: { name: 'slug', type: 'text', primaryKey: false, notNull: false },
    name: { name: 'name', type: 'text', primaryKey: false, notNull: true },
    href: { name: 'href', type: 'text', primaryKey: false, notNull: true },
    map_href: { name: 'map_href', type: 'text', primaryKey: false, notNull: false },
    source_id: { name: 'source_id', type: 'text', primaryKey: false, notNull: false },
    tags: { name: 'tags', type: 'text[]', primaryKey: false, notNull: true, default: 'ARRAY[]::text[]' },
    meta: { name: 'meta', type: 'jsonb', primaryKey: false, notNull: true, default: "'{}'::jsonb" },
    search_text: { name: 'search_text', type: 'text', primaryKey: false, notNull: true },
    search_vector: {
      name: 'search_vector',
      type: 'tsvector',
      primaryKey: false,
      notNull: false,
      generated: { as: 'to_tsvector(\'english\', coalesce("search_text", \'\'))', type: 'stored' },
    },
    updated_at: { name: 'updated_at', type: 'timestamp with time zone', primaryKey: false, notNull: true, default: 'now()' },
  },
  indexes: {
    catalog_entries_kind_idx: {
      name: 'catalog_entries_kind_idx',
      columns: [{ expression: 'kind', isExpression: false, asc: true, nulls: 'last' }],
      isUnique: false,
      concurrently: false,
      method: 'btree',
      with: {},
    },
    catalog_entries_place_idx: {
      name: 'catalog_entries_place_idx',
      columns: [{ expression: 'place_id', isExpression: false, asc: true, nulls: 'last' }],
      isUnique: false,
      concurrently: false,
      method: 'btree',
      with: {},
    },
    catalog_entries_href_idx: {
      name: 'catalog_entries_href_idx',
      columns: [{ expression: 'href', isExpression: false, asc: true, nulls: 'last' }],
      isUnique: false,
      concurrently: false,
      method: 'btree',
      with: {},
    },
    catalog_entries_search_vector_idx: {
      name: 'catalog_entries_search_vector_idx',
      columns: [{ expression: 'search_vector', isExpression: false, asc: true, nulls: 'last' }],
      isUnique: false,
      concurrently: false,
      method: 'gin',
      with: {},
    },
  },
  foreignKeys: {
    catalog_entries_place_id_catalog_places_id_fk: {
      name: 'catalog_entries_place_id_catalog_places_id_fk',
      tableFrom: 'catalog_entries',
      tableTo: 'catalog_places',
      columnsFrom: ['place_id'],
      columnsTo: ['id'],
      onDelete: 'cascade',
      onUpdate: 'no action',
    },
  },
  compositePrimaryKeys: {},
  uniqueConstraints: {},
  policies: {},
  checkConstraints: {},
  isRLSEnabled: false,
};

prev.tables['public.catalog_poi'] = {
  name: 'catalog_poi',
  schema: '',
  columns: {
    place_id: { name: 'place_id', type: 'text', primaryKey: true, notNull: true },
    kind: { name: 'kind', type: 'text', primaryKey: false, notNull: true },
    section_id: { name: 'section_id', type: 'text', primaryKey: false, notNull: true },
    section_title: { name: 'section_title', type: 'text', primaryKey: false, notNull: true },
    href: { name: 'href', type: 'text', primaryKey: false, notNull: true },
    state: { name: 'state', type: 'text', primaryKey: false, notNull: true },
    state_name: { name: 'state_name', type: 'text', primaryKey: false, notNull: true },
    lists: { name: 'lists', type: 'text[]', primaryKey: false, notNull: true, default: 'ARRAY[]::text[]' },
    peak_href: { name: 'peak_href', type: 'text', primaryKey: false, notNull: false },
    has_forecast: { name: 'has_forecast', type: 'boolean', primaryKey: false, notNull: true, default: false },
    is_base: { name: 'is_base', type: 'boolean', primaryKey: false, notNull: true, default: false },
    display_name: { name: 'display_name', type: 'text', primaryKey: false, notNull: false },
  },
  indexes: {
    catalog_poi_kind_idx: {
      name: 'catalog_poi_kind_idx',
      columns: [{ expression: 'kind', isExpression: false, asc: true, nulls: 'last' }],
      isUnique: false,
      concurrently: false,
      method: 'btree',
      with: {},
    },
    catalog_poi_state_idx: {
      name: 'catalog_poi_state_idx',
      columns: [{ expression: 'state', isExpression: false, asc: true, nulls: 'last' }],
      isUnique: false,
      concurrently: false,
      method: 'btree',
      with: {},
    },
  },
  foreignKeys: {
    catalog_poi_place_id_catalog_places_id_fk: {
      name: 'catalog_poi_place_id_catalog_places_id_fk',
      tableFrom: 'catalog_poi',
      tableTo: 'catalog_places',
      columnsFrom: ['place_id'],
      columnsTo: ['id'],
      onDelete: 'cascade',
      onUpdate: 'no action',
    },
  },
  compositePrimaryKeys: {},
  uniqueConstraints: {},
  policies: {},
  checkConstraints: {},
  isRLSEnabled: false,
};

prev.tables['public.catalog_mountain_peaks'] = {
  name: 'catalog_mountain_peaks',
  schema: '',
  columns: {
    mountain_place_id: { name: 'mountain_place_id', type: 'text', primaryKey: false, notNull: true },
    peak_slug: { name: 'peak_slug', type: 'text', primaryKey: false, notNull: true },
    list_id: { name: 'list_id', type: 'text', primaryKey: false, notNull: true },
    list_short: { name: 'list_short', type: 'text', primaryKey: false, notNull: true },
    list_name: { name: 'list_name', type: 'text', primaryKey: false, notNull: true },
  },
  indexes: {},
  foreignKeys: {
    catalog_mountain_peaks_mountain_place_id_catalog_places_id_fk: {
      name: 'catalog_mountain_peaks_mountain_place_id_catalog_places_id_fk',
      tableFrom: 'catalog_mountain_peaks',
      tableTo: 'catalog_places',
      columnsFrom: ['mountain_place_id'],
      columnsTo: ['id'],
      onDelete: 'cascade',
      onUpdate: 'no action',
    },
  },
  compositePrimaryKeys: {
    catalog_mountain_peaks_mountain_place_id_peak_slug_pk: {
      name: 'catalog_mountain_peaks_mountain_place_id_peak_slug_pk',
      columns: ['mountain_place_id', 'peak_slug'],
    },
  },
  uniqueConstraints: {},
  policies: {},
  checkConstraints: {},
  isRLSEnabled: false,
};

const next = {
  ...prev,
  id: randomUUID(),
  prevId: '940509f2-5304-4d50-8410-6352f64abba7',
};

fs.writeFileSync('drizzle/meta/0037_snapshot.json', `${JSON.stringify(next, null, 2)}\n`);
console.log('wrote drizzle/meta/0037_snapshot.json');