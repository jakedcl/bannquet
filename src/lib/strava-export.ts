import type { Activity } from '@/lib/activities';

/** `tracks.external_source` for rows that came from a Strava account export. */
export const STRAVA_EXPORT_SOURCE = 'strava-export';

/**
 * Parse CSV text (RFC 4180: quoted fields, doubled quotes, newlines inside quotes).
 * Strava's activities.csv repeats some header names, so callers read columns by index.
 */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  const input = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  for (let index = 0; index < input.length; index += 1) {
    const char = input[index];
    if (quoted) {
      if (char === '"') {
        if (input[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          quoted = false;
        }
      } else {
        field += char;
      }
      continue;
    }
    if (char === '"') {
      quoted = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && input[index + 1] === '\n') index += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }
  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

/** Strava activity types Bannquet keeps. Anything else (Swim, Yoga...) is skipped. */
const TYPE_TO_ACTIVITY: Record<string, Activity> = {
  // Slides and Trap Dike get logged as climbs; with a GPS track they read best as hikes.
  'Rock Climb': 'hike',
  Run: 'run',
  'Trail Run': 'trail_run',
  'Virtual Run': 'run',
  Hike: 'hike',
  Walk: 'walk',
  Ride: 'bike',
  'E-Bike Ride': 'bike',
  'Mountain Bike Ride': 'bike',
  'E-Mountain Bike Ride': 'bike',
  'Gravel Ride': 'bike',
  'Backcountry Ski': 'ski',
  'Alpine Ski': 'ski',
  'Nordic Ski': 'ski',
  Snowboard: 'snowboard',
};

export function mapStravaType(type: string): Activity | null {
  return TYPE_TO_ACTIVITY[type.trim()] ?? null;
}

/**
 * Runs, walks and rides usually start at home, so their ends are hidden by default.
 * Hikes and ski days start at trailheads.
 */
export function hideEndsFor(activity: Activity): boolean {
  return activity === 'run' || activity === 'trail_run' || activity === 'walk' || activity === 'bike';
}

/** Rough box around Bannquet's area: NY, PA, NJ and New England. */
export function isNortheast(lat: number, lng: number): boolean {
  return lat >= 39.5 && lat <= 47.6 && lng >= -80.6 && lng <= -66.8;
}

const MONTHS: Record<string, number> = {
  Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11,
};

/** Strava export dates look like `Nov 28, 2026, 8:43:14 PM` and are in UTC. */
export function parseStravaDate(value: string): string | null {
  const match = /^([A-Z][a-z]{2}) (\d{1,2}), (\d{4}), (\d{1,2}):(\d{2}):(\d{2}) ([AP]M)$/.exec(value.trim());
  if (!match) return null;
  const month = MONTHS[match[1]!];
  if (month == null) return null;
  let hour = Number(match[4]) % 12;
  if (match[7] === 'PM') hour += 12;
  const at = Date.UTC(Number(match[3]), month, Number(match[2]), hour, Number(match[5]), Number(match[6]));
  return Number.isFinite(at) ? new Date(at).toISOString() : null;
}

export type StravaActivityRow = {
  id: string;
  date: string | null;
  name: string;
  type: string;
  description: string;
  filename: string;
  movingS: number | null;
  distanceM: number | null;
  elevGainM: number | null;
};

function columnIndex(header: string[], name: string, which: 'first' | 'last'): number {
  return which === 'first' ? header.indexOf(name) : header.lastIndexOf(name);
}

function wholeNumber(value: string | undefined): number | null {
  if (value == null || value.trim() === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed) : null;
}

/**
 * Read activities.csv. The first "Distance" is display units (km or mi); the
 * later one is meters, so distance and times come from the last matching column.
 */
export function readActivitiesCsv(text: string): StravaActivityRow[] {
  const [header, ...rows] = parseCsv(text);
  if (!header) return [];
  const at = {
    id: columnIndex(header, 'Activity ID', 'first'),
    date: columnIndex(header, 'Activity Date', 'first'),
    name: columnIndex(header, 'Activity Name', 'first'),
    type: columnIndex(header, 'Activity Type', 'first'),
    description: columnIndex(header, 'Activity Description', 'first'),
    filename: columnIndex(header, 'Filename', 'first'),
    movingS: columnIndex(header, 'Moving Time', 'last'),
    distanceM: columnIndex(header, 'Distance', 'last'),
    elevGainM: columnIndex(header, 'Elevation Gain', 'last'),
  };
  for (const key of ['id', 'name', 'type', 'filename'] as const) {
    if (at[key] < 0) throw new Error(`activities.csv has no "${key}" column.`);
  }
  const cell = (row: string[], index: number) => (index >= 0 ? (row[index] ?? '') : '');
  return rows
    .filter((row) => cell(row, at.id).trim() !== '')
    .map((row) => ({
      id: cell(row, at.id).trim(),
      date: parseStravaDate(cell(row, at.date)),
      name: cell(row, at.name).trim(),
      type: cell(row, at.type).trim(),
      description: cell(row, at.description).trim(),
      filename: cell(row, at.filename).trim(),
      movingS: wholeNumber(cell(row, at.movingS)),
      distanceM: wholeNumber(cell(row, at.distanceM)),
      elevGainM: wholeNumber(cell(row, at.elevGainM)),
    }));
}
