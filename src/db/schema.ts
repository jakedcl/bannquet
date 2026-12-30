import { sql } from 'drizzle-orm';
import {
  boolean,
  customType,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { ACTIVITIES } from '../lib/activities';

/**
 * PostGIS geography columns. The first migration enables the postgis extension.
 * Point values are written as `ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography`.
 */
export const geographyPoint = customType<{ data: string; driverData: string }>({
  dataType() {
    return 'geography(Point,4326)';
  },
});

const tsvector = customType<{ data: string; driverData: string }>({
  dataType() {
    return 'tsvector';
  },
});

export const geographyLine = customType<{ data: string; driverData: string }>({
  dataType() {
    return 'geography(LineString,4326)';
  },
});

const createdAt = timestamp('created_at', { withTimezone: true }).defaultNow().notNull();

export const userRoleEnum = pgEnum('user_role', ['member', 'admin', 'pending']);
export const activityEnum = pgEnum('activity', ACTIVITIES);
export const pinKindEnum = pgEnum('pin_kind', [
  'trailhead',
  'camp',
  'water',
  'view',
  'hazard',
  'put_in',
  'parking',
  'crag',
  'other',
]);
export const trackSourceEnum = pgEnum('track_source', ['strava', 'gpx']);
export const pointSourceEnum = pgEnum('point_source', ['exif', 'manual']);
export const photoRouteSourceEnum = pgEnum('photo_route_source', ['auto', 'manual']);

export const users = pgTable('users', {
  id: text('id').primaryKey(),
  email: text('email').unique(),
  handle: text('handle').unique(),
  displayName: text('display_name'),
  avatarUrl: text('avatar_url'),
  homeRegion: text('home_region'),
  bio: text('bio'),
  favoriteActivities: text('favorite_activities').array().notNull().default(sql`ARRAY[]::text[]`),
  role: userRoleEnum('role').notNull().default('member'),
  homeScreenTipSeenAt: timestamp('home_screen_tip_seen_at', { withTimezone: true }),
  lastSignInAt: timestamp('last_sign_in_at', { withTimezone: true }),
  createdAt,
});

export const signInAttempts = pgTable(
  'sign_in_attempts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    bucketKey: text('bucket_key').notNull(),
    attemptedAt: timestamp('attempted_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('sign_in_attempts_bucket_attempted_idx').on(table.bucketKey, table.attemptedAt)],
);

export const handleRedirects = pgTable('handle_redirects', {
  handle: text('handle').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
});

export const passwordResetLinks = pgTable('password_reset_links', {
  id: uuid('id').primaryKey().defaultRandom(),
  tokenHash: text('token_hash').notNull().unique(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  createdBy: text('created_by').references(() => users.id, { onDelete: 'set null' }),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  usedAt: timestamp('used_at', { withTimezone: true }),
  emailed: boolean('emailed').notNull().default(false),
  createdAt,
});

export const invites = pgTable('invites', {
  id: uuid('id').primaryKey().defaultRandom(),
  code: text('code').notNull().unique(),
  email: text('email'),
  invitedBy: text('invited_by').references(() => users.id, { onDelete: 'set null' }),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  usedBy: text('used_by').references(() => users.id, { onDelete: 'set null' }),
  usedAt: timestamp('used_at', { withTimezone: true }),
  createdAt,
});

export const feedPosts = pgTable(
  'posts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    title: text('title').notNull(),
    body: text('body').notNull().default(''),
    createdBy: text('created_by').references(() => users.id, { onDelete: 'set null' }),
    createdAt,
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('posts_created_by_idx').on(table.createdBy),
    index('posts_created_at_idx').on(table.createdAt),
  ],
);

export const pins = pgTable(
  'pins',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    kind: pinKindEnum('kind').notNull().default('other'),
    activity: activityEnum('activity'),
    point: geographyPoint('point').notNull(),
    title: text('title').notNull(),
    note: text('note'),
    visitedOn: date('visited_on'),
    createdBy: text('created_by').references(() => users.id, { onDelete: 'set null' }),
    /** e.g. adk-import — idempotent import and bulk delete only. */
    source: text('source'),
    externalId: text('external_id'),
    createdAt,
  },
  (table) => [
    index('pins_point_idx').using('gist', table.point),
    index('pins_created_by_idx').on(table.createdBy),
    uniqueIndex('pins_import_dedupe_idx')
      .on(table.source, table.externalId)
      .where(sql`${table.source} is not null and ${table.externalId} is not null`),
  ],
);

export const tracks = pgTable(
  'tracks',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id').references(() => users.id, { onDelete: 'set null' }),
    source: trackSourceEnum('source').notNull(),
    name: text('name').notNull(),
    title: text('title'),
    notes: text('notes'),
    activity: activityEnum('activity').notNull(),
    line: geographyLine('line').notNull(),
    distanceM: integer('distance_m'),
    elevGainM: integer('elev_gain_m'),
    movingS: integer('moving_s'),
    startedAt: timestamp('started_at', { withTimezone: true }),
    endedAt: timestamp('ended_at', { withTimezone: true }),
    /** Hide the first and last stretch from everyone but the owner. */
    hideEnds: boolean('hide_ends').notNull().default(false),
    externalSource: text('external_source'),
    externalId: text('external_id'),
    /** Sanity document `_updatedAt` at last import; used to decide whether to re-sync. */
    externalRev: text('external_rev'),
    createdAt,
  },
  (table) => [
    index('tracks_line_idx').using('gist', table.line),
    index('tracks_user_idx').on(table.userId),
    uniqueIndex('tracks_external_sync_unique').on(table.externalSource, table.externalId),
  ],
);

export const photos = pgTable(
  'photos',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id').references(() => users.id, { onDelete: 'set null' }),
    blobUrl: text('blob_url').notNull(),
    thumbUrl: text('thumb_url'),
    width: integer('width'),
    height: integer('height'),
    takenAt: timestamp('taken_at', { withTimezone: true }),
    point: geographyPoint('point'),
    pointSource: pointSourceEnum('point_source'),
    caption: text('caption'),
    alt: text('alt'),
    pinId: uuid('pin_id').references(() => pins.id, { onDelete: 'set null' }),
    legacySanityAssetId: text('legacy_sanity_asset_id'),
    externalSource: text('external_source'),
    externalId: text('external_id'),
    /** Sanity document `_updatedAt` at last import; used to decide whether to re-sync. */
    externalRev: text('external_rev'),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt,
  },
  (table) => [
    index('photos_point_idx').using('gist', table.point),
    uniqueIndex('photos_external_sync_unique').on(table.externalSource, table.externalId),
  ],
);

export const postPins = pgTable(
  'post_pins',
  {
    postId: uuid('post_id').notNull().references(() => feedPosts.id, { onDelete: 'cascade' }),
    pinId: uuid('pin_id').notNull().references(() => pins.id, { onDelete: 'cascade' }),
  },
  (table) => [primaryKey({ columns: [table.postId, table.pinId] })],
);

export const postRoutes = pgTable(
  'post_routes',
  {
    postId: uuid('post_id').notNull().references(() => feedPosts.id, { onDelete: 'cascade' }),
    trackId: uuid('track_id').notNull().references(() => tracks.id, { onDelete: 'cascade' }),
  },
  (table) => [primaryKey({ columns: [table.postId, table.trackId] })],
);

export const postPhotos = pgTable(
  'post_photos',
  {
    postId: uuid('post_id').notNull().references(() => feedPosts.id, { onDelete: 'cascade' }),
    photoId: uuid('photo_id').notNull().references(() => photos.id, { onDelete: 'cascade' }),
  },
  (table) => [primaryKey({ columns: [table.postId, table.photoId] })],
);

export const photoRoutes = pgTable(
  'photo_routes',
  {
    photoId: uuid('photo_id').notNull().references(() => photos.id, { onDelete: 'cascade' }),
    trackId: uuid('track_id').notNull().references(() => tracks.id, { onDelete: 'cascade' }),
    source: photoRouteSourceEnum('source').notNull(),
    createdAt,
  },
  (table) => [
    primaryKey({ columns: [table.photoId, table.trackId] }),
    index('photo_routes_track_idx').on(table.trackId),
    index('photo_routes_photo_idx').on(table.photoId),
  ],
);

export const photoRouteUnlinks = pgTable(
  'photo_route_unlinks',
  {
    photoId: uuid('photo_id').notNull().references(() => photos.id, { onDelete: 'cascade' }),
    trackId: uuid('track_id').notNull().references(() => tracks.id, { onDelete: 'cascade' }),
    createdAt,
  },
  (table) => [primaryKey({ columns: [table.photoId, table.trackId] })],
);

export const chatMessages = pgTable(
  'chat_messages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id').references(() => users.id, { onDelete: 'set null' }),
    body: text('body').notNull().default(''),
    refKind: text('ref_kind'),
    refId: uuid('ref_id'),
    createdAt,
  },
  (table) => [index('chat_messages_created_idx').on(table.createdAt, table.id)],
);

/**
 * Mirror of the peak lists in config/challenges/*.json, kept only so `summits`
 * has a foreign key. The JSON is the source of truth; ensurePeaks() copies it in.
 */
export const peaks = pgTable(
  'peaks',
  {
    slug: text('slug').primaryKey(),
    name: text('name').notNull(),
    list: text('list').notNull(),
    elevationFt: integer('elevation_ft').notNull(),
    point: geographyPoint('point').notNull(),
    info: text('info'),
  },
  (table) => [index('peaks_point_idx').using('gist', table.point)],
);

/**
 * The last good reading from each weather station, exactly as the station sent it, so a station can still be shown
 * (greyed, labelled as a saved reading) when its source does not answer. One row per station; no history.
 */
export const stationLatestReadings = pgTable(
  'station_latest_readings',
  {
    source: text('source').notNull(),
    stationId: text('station_id').notNull(),
    reading: jsonb('reading').$type<Record<string, unknown>>().notNull(),
    /** The station's own time for the reading, never the time we fetched it. */
    observedAt: timestamp('observed_at', { withTimezone: true }).notNull(),
    savedAt: timestamp('saved_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.source, table.stationId] })],
);

/** Seen Sanity webhook idempotency keys (dedupe retries). */
export const webhookDeliveries = pgTable('webhook_deliveries', {
  idempotencyKey: text('idempotency_key').primaryKey(),
  createdAt,
});

/** Items removed on Bannquet that must not be re-imported from an external feed. */
export const syncExclusions = pgTable(
  'sync_exclusions',
  {
    externalSource: text('external_source').notNull(),
    externalId: text('external_id').notNull(),
    createdAt,
  },
  (table) => [primaryKey({ columns: [table.externalSource, table.externalId] })],
);

/**
 * Canonical geographic identity: one row per mountain, peak summit, station, gauge hub, etc.
 * Search/list "faces" live in `catalog_entries`; POI hub membership in `catalog_poi`.
 */
export const catalogPlaces = pgTable(
  'catalog_places',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    lat: doublePrecision('lat'),
    lng: doublePrecision('lng'),
    elevationFt: integer('elevation_ft'),
    state: text('state'),
    region: text('region'),
    /** land | water | both */
    terrain: text('terrain'),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('catalog_places_state_idx').on(table.state),
    index('catalog_places_name_idx').on(table.name),
  ],
);

/** Searchable catalog surface (command palette, map `?selected=`, detail drawer). */
export const catalogEntries = pgTable(
  'catalog_entries',
  {
    id: text('id').primaryKey(),
    placeId: text('place_id').references(() => catalogPlaces.id, { onDelete: 'cascade' }),
    kind: text('kind').notNull(),
    slug: text('slug'),
    name: text('name').notNull(),
    href: text('href').notNull(),
    mapHref: text('map_href'),
    sourceId: text('source_id'),
    tags: text('tags').array().notNull().default(sql`ARRAY[]::text[]`),
    meta: jsonb('meta').$type<Record<string, unknown>>().notNull().default(sql`'{}'::jsonb`),
    searchText: text('search_text').notNull(),
    searchVector: tsvector('search_vector').generatedAlwaysAs(
      sql`to_tsvector('english', coalesce("search_text", ''))`,
    ),
    /** SHA-256 of the git seed row; deploy sync skips mountain/peak rows when this still matches. */
    repoFingerprint: text('repo_fingerprint'),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('catalog_entries_kind_idx').on(table.kind),
    index('catalog_entries_place_idx').on(table.placeId),
    index('catalog_entries_href_idx').on(table.href),
    index('catalog_entries_search_vector_idx').using('gin', table.searchVector),
  ],
);

/** Curated rows on `/places` (170 POIs: mountains, river gauges, saltwater hubs). */
export const catalogPoi = pgTable(
  'catalog_poi',
  {
    placeId: text('place_id')
      .primaryKey()
      .references(() => catalogPlaces.id, { onDelete: 'cascade' }),
    kind: text('kind').notNull(),
    sectionId: text('section_id').notNull(),
    sectionTitle: text('section_title').notNull(),
    href: text('href').notNull(),
    state: text('state').notNull(),
    stateName: text('state_name').notNull(),
    lists: text('lists').array().notNull().default(sql`ARRAY[]::text[]`),
    peakHref: text('peak_href'),
    hasForecast: boolean('has_forecast').notNull().default(false),
    isBase: boolean('is_base').notNull().default(false),
    /** Optional label override (e.g. USGS gauge title from map geojson). */
    displayName: text('display_name'),
    /** SHA-256 of the git POI seed row; deploy sync skips the row when this still matches. */
    repoFingerprint: text('repo_fingerprint'),
  },
  (table) => [
    index('catalog_poi_kind_idx').on(table.kind),
    index('catalog_poi_state_idx').on(table.state),
  ],
);

/** One-shot imported JSON snapshots (challenge lists, forecast places, station directory). Runtime reads these, not repo files. */
export const catalogBlobs = pgTable('catalog_blobs', {
  key: text('key').primaryKey(),
  data: jsonb('data').$type<Record<string, unknown>>().notNull(),
  /** SHA-256 of the git JSON snapshot; deploy sync skips the blob when this still matches. */
  repoFingerprint: text('repo_fingerprint'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

/** Operator webcams (full embed/link config). Search/list uses `catalog_entries` kind `webcam`. */
export const catalogWebcams = pgTable('catalog_webcams', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  operator: text('operator').notNull(),
  hostCredit: text('host_credit'),
  terms: text('terms').notNull(),
  termsNote: text('terms_note'),
  presentation: text('presentation').notNull(),
  viewUrl: text('view_url').notNull(),
  embedUrl: text('embed_url'),
  stillUrl: text('still_url'),
  stillCredit: text('still_credit'),
  sourceId: text('source_id'),
  kind: text('kind').notNull(),
  state: text('state').notNull(),
  elevationFt: integer('elevation_ft'),
  about: text('about').notNull(),
  lat: doublePrecision('lat'),
  lng: doublePrecision('lng'),
  placeIds: text('place_ids').array().notNull().default(sql`ARRAY[]::text[]`),
  excludePlaceIds: text('exclude_place_ids').array().notNull().default(sql`ARRAY[]::text[]`),
  stationIds: text('station_ids').array().notNull().default(sql`ARRAY[]::text[]`),
  dynamic: boolean('dynamic').notNull().default(true),
  catalogOnly: boolean('catalog_only').notNull().default(false),
  onDemand: boolean('on_demand').notNull().default(false),
  /** SHA-256 of canonical repo JSON; deploy sync skips rows when this still matches. */
  repoFingerprint: text('repo_fingerprint'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

/** Peak list slug paired with a forecast place id (`list-pairs.json`). */
export const catalogPeakPairs = pgTable('catalog_peak_pairs', {
  peakSlug: text('peak_slug').primaryKey(),
  placeId: text('place_id').notNull(),
});

/** Per-station feed wiring (source, tag, coop/road/resort ids) — not the search row alone. */
export const catalogStationFeeds = pgTable(
  'catalog_station_feeds',
  {
    id: text('id').primaryKey(),
    source: text('source').notNull(),
    name: text('name').notNull(),
    tag: text('tag').notNull(),
    state: text('state').notNull(),
    elevationFt: integer('elevation_ft'),
    feedExtra: jsonb('feed_extra').$type<Record<string, unknown>>().notNull().default(sql`'{}'::jsonb`),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('catalog_station_feeds_state_idx').on(table.state)],
);

/** Station map coordinates and optional “no pin” reason. */
export const catalogStationLocations = pgTable('catalog_station_locations', {
  id: text('id').primaryKey(),
  lat: doublePrecision('lat'),
  lng: doublePrecision('lng'),
  elevationFt: integer('elevation_ft'),
  basis: text('basis'),
  approximate: boolean('approximate'),
  noLocationReason: text('no_location_reason'),
});

/** Challenge-list peaks tied to a mountain row (bagging + Mountains index). */
export const catalogMountainPeaks = pgTable(
  'catalog_mountain_peaks',
  {
    mountainPlaceId: text('mountain_place_id')
      .notNull()
      .references(() => catalogPlaces.id, { onDelete: 'cascade' }),
    peakSlug: text('peak_slug').notNull(),
    listId: text('list_id').notNull(),
    listShort: text('list_short').notNull(),
    listName: text('list_name').notNull(),
    /** SHA-256 of the git mountain-peak seed row; deploy sync skips the row when this still matches. */
    repoFingerprint: text('repo_fingerprint'),
  },
  (table) => [primaryKey({ columns: [table.mountainPlaceId, table.peakSlug] })],
);

/**
 * One row per answered Ask Bannquet request. No question text, IP, or user data.
 * Daily caps and the admin spend card read COUNT/SUM over created_at.
 */
export const askUsage = pgTable(
  'ask_usage',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    createdAt,
    inputTokens: integer('input_tokens').notNull(),
    outputTokens: integer('output_tokens').notNull(),
    estimatedUsd: doublePrecision('estimated_usd').notNull(),
    model: text('model').notNull(),
    toolCallCount: integer('tool_call_count').notNull(),
  },
  (table) => [index('ask_usage_created_at_idx').on(table.createdAt)],
);

export const summits = pgTable(
  'summits',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    peakSlug: text('peak_slug')
      .notNull()
      .references(() => peaks.slug, { onDelete: 'cascade' }),
    verified: boolean('verified').notNull().default(false),
    createdAt,
  },
  (table) => [
    // One row per visit, so a member can log the same peak more than once.
    index('summits_user_peak_idx').on(table.userId, table.peakSlug),
  ],
);

