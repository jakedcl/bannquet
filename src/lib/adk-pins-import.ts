/**
 * One-time import of Jake's old adkmap pins (see data/adk-pins/deep-match.csv).
 * Verdict `not_on_map` rows only; dedupe key (source, external_id).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { PinKind } from '@/lib/pin-kinds';
import { ADK_IMPORT_SOURCE, ADK_IMPORT_TYPE_LABELS, adkImportTypeLabel } from '@/lib/adk-pins/constants';

export { ADK_IMPORT_SOURCE, ADK_IMPORT_TYPE_LABELS, adkImportTypeLabel } from '@/lib/adk-pins/constants';

export type AdkDeepMatchRow = {
  pinId: string;
  name: string;
  type: string;
  lat: number;
  lng: number;
  elevationFt: string | null;
  verdict: string;
};

export type AdkImportPin = {
  externalId: string;
  title: string;
  kind: PinKind;
  importType: string;
  lat: number;
  lng: number;
  note: string | null;
};

const ADK_TYPE_TO_KIND: Record<string, PinKind> = {
  canoe_access_points: 'put_in',
  leantos: 'camp',
  parking: 'parking',
  primitive_sites: 'camp',
  trailheads: 'trailhead',
  viewpoints: 'view',
  waterfalls: 'water',
};

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let index = 0; index < line.length; index += 1) {
    const ch = line[index];
    if (ch === '"') {
      inQuotes = !inQuotes;
      continue;
    }
    if (ch === ',' && !inQuotes) {
      out.push(cur);
      cur = '';
      continue;
    }
    cur += ch;
  }
  out.push(cur);
  return out;
}

export function readAdkDeepMatchCsv(csvText: string): AdkDeepMatchRow[] {
  const lines = csvText.split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (lines.length < 2) return [];
  const header = parseCsvLine(lines[0]);
  const index = (name: string) => {
    const at = header.indexOf(name);
    if (at < 0) throw new Error(`deep-match.csv missing column: ${name}`);
    return at;
  };
  const iPin = index('pin_id');
  const iName = index('name');
  const iType = index('type');
  const iLat = index('lat');
  const iLng = index('lng');
  const iElev = index('elevation_ft');
  const iVerdict = index('verdict');

  const rows: AdkDeepMatchRow[] = [];
  for (let lineIndex = 1; lineIndex < lines.length; lineIndex += 1) {
    const parts = parseCsvLine(lines[lineIndex]);
    const lat = Number(parts[iLat]);
    const lng = Number(parts[iLng]);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    rows.push({
      pinId: parts[iPin],
      name: parts[iName],
      type: parts[iType],
      lat,
      lng,
      elevationFt: parts[iElev]?.trim() ? parts[iElev].trim() : null,
      verdict: parts[iVerdict],
    });
  }
  return rows;
}

function pinTitle(row: AdkDeepMatchRow): string {
  const trimmed = row.name.trim();
  if (trimmed && trimmed.toLowerCase() !== 'no name') return trimmed;
  const label = adkImportTypeLabel(row.type);
  return label || 'Pin';
}

function pinNote(row: AdkDeepMatchRow): string | null {
  if (!row.elevationFt) return null;
  const feet = Number(row.elevationFt);
  if (!Number.isFinite(feet)) return null;
  return `${Math.round(feet)} ft`;
}

export function adkRowsToImport(rows: readonly AdkDeepMatchRow[]): { pins: AdkImportPin[]; skipped: Record<string, number> } {
  const skipped: Record<string, number> = {};
  const pins: AdkImportPin[] = [];
  for (const row of rows) {
    skipped[row.verdict] = (skipped[row.verdict] ?? 0) + 1;
    if (row.verdict !== 'not_on_map') continue;
    const kind = ADK_TYPE_TO_KIND[row.type];
    if (!kind) {
      skipped.unknown_type = (skipped.unknown_type ?? 0) + 1;
      continue;
    }
    pins.push({
      externalId: row.pinId,
      title: pinTitle(row),
      kind,
      importType: row.type,
      lat: row.lat,
      lng: row.lng,
      note: pinNote(row),
    });
  }
  return { pins, skipped };
}

export function loadAdkImportPlan(repoRoot = process.cwd()): { pins: AdkImportPin[]; skipped: Record<string, number> } {
  const path = join(repoRoot, 'data/adk-pins/deep-match.csv');
  const rows = readAdkDeepMatchCsv(readFileSync(path, 'utf8'));
  return adkRowsToImport(rows);
}

export function countAdkImportsByType(pins: readonly AdkImportPin[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const pin of pins) {
    const label = adkImportTypeLabel(pin.importType);
    counts[label] = (counts[label] ?? 0) + 1;
  }
  return counts;
}

export function sqlEscape(value: string): string {
  return value.replace(/'/g, "''");
}

/** Hand-run INSERT batch; user id resolved by handle at execution time. */
export function buildAdkImportSql(pins: readonly AdkImportPin[], handle = 'jakedcl'): string {
  const lines = [
    '-- One-time adkmap pin import. Apply after drizzle/0032_pins_adk_import.sql on preview, then main at merge.',
    '-- Idempotent: ON CONFLICT (source, external_id) DO NOTHING.',
    `DO $$`,
    `DECLARE owner_id text;`,
    `BEGIN`,
    `  SELECT id INTO owner_id FROM users WHERE lower(handle) = lower('${sqlEscape(handle)}') LIMIT 1;`,
    `  IF owner_id IS NULL THEN`,
    `    RAISE EXCEPTION 'No user with handle ${sqlEscape(handle)}';`,
    `  END IF;`,
  ];
  for (const pin of pins) {
    const note = pin.note ? `'${sqlEscape(pin.note)}'` : 'NULL';
    lines.push(
      `  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)`,
      `  VALUES (`,
      `    '${pin.kind}'::pin_kind,`,
      `    ST_SetSRID(ST_MakePoint(${pin.lng}, ${pin.lat}), 4326)::geography,`,
      `    '${sqlEscape(pin.title)}',`,
      `    ${note},`,
      `    owner_id,`,
      `    '${ADK_IMPORT_SOURCE}',`,
      `    '${sqlEscape(pin.externalId)}',`,
      `    '${sqlEscape(pin.importType)}'`,
      `  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;`,
    );
  }
  lines.push(`END $$;`);
  return lines.join('\n');
}