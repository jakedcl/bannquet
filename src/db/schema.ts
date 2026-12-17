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

/** Static catalog entities for unified search (mountains, stations, places, gauges, menu pages). */
export const catalogItems = pgTable(
  'catalog_items',
  {
    id: text('id').primaryKey(),
    slug: text('slug'),
    kind: text('kind').notNull(),
    name: text('name').notNull(),
    region: text('region'),
    state: text('state'),
    lat: doublePrecision('lat'),
    lng: doublePrecision('lng'),
    elevationFt: integer('elevation_ft'),
    tags: text('tags').array().notNull().default(sql`ARRAY[]::text[]`),
    href: text('href').notNull(),
    mapHref: text('map_href'),
    sourceId: text('source_id'),
    where: text('where'),
    meta: jsonb('meta').$type<Record<string, unknown>>().notNull().default(sql`'{}'::jsonb`),
    searchText: text('search_text').notNull(),
    searchVector: tsvector('search_vector').generatedAlwaysAs(
      sql`to_tsvector('english', coalesce("search_text", ''))`,
    ),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('catalog_items_kind_idx').on(table.kind),
    index('catalog_items_state_idx').on(table.state),
    index('catalog_items_href_idx').on(table.href),
    index('catalog_items_search_vector_idx').using('gin', table.searchVector),
  ],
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

