import type { ForecastMatrixColumn } from '@/lib/mountain-weather/forecast-matrix';
import { buildMtnDisplay } from '@/lib/mountain-weather/mtn-display';
import type { MtnAmount, MtnPointBundle } from '@/lib/mountain-weather/mtn-point-types';
import type { SourceResult } from '@/lib/mountain-weather/source-types';

/** Serializable per-hour summit detail extracted from a mountain point forecast for ForecastMatrix. */
export type MtnMatrixRowInput = {
  /** ISO UTC timestamp if known (enhanced feed). */
  timeIso: string | null;
  /** Display label fallback (e.g. "Dec 23, 6 AM"). */
  label: string;
  windDirDeg: number | null;
  sky: string | null;
  lightning: string | null;
};

export type MtnMatrixIceBlock = {
  label: string;
  iceText: string;
};

export type MtnMatrixOverlay = {
  rows: MtnMatrixRowInput[];
  iceBlocks: MtnMatrixIceBlock[];
};

const ET = 'America/New_York';

function isPositiveAmount(amount: MtnAmount): boolean {
  if (amount == null) return false;
  if (typeof amount === 'number') return Number.isFinite(amount) && amount > 0;
  if (typeof amount === 'object' && amount !== null) {
    if ('max' in amount && typeof amount.max === 'number' && amount.max > 0) return true;
    if ('min' in amount && typeof amount.min === 'number' && amount.min > 0) return true;
  }
  return false;
}

function fmtIceAmount(amount: MtnAmount): string {
  if (amount == null) return '—';
  if (typeof amount === 'number') return amount > 0 ? `${amount}"` : '—';
  if (typeof amount === 'object' && amount !== null) {
    const min = 'min' in amount ? amount.min : null;
    const max = 'max' in amount ? amount.max : null;
    if (min != null && max != null && max > 0) return min === max ? `${min}"` : `${min}–${max}"`;
    if (max != null && max > 0) return `${max}"`;
    if (min != null && min > 0) return `${min}"`;
  }
  return '—';
}

export function extractMtnMatrixOverlay(
  result: SourceResult<MtnPointBundle> | null | undefined,
): MtnMatrixOverlay | null {
  if (!result || result.status === 'error' || !result.data) return null;
  const display = buildMtnDisplay(result.data);
  const rows: MtnMatrixRowInput[] = display.hourly.map((row) => {
    const d = row.time instanceof Date ? row.time : new Date(row.time);
    const timeIso = Number.isNaN(d.getTime()) ? null : d.toISOString();
    return {
      timeIso,
      label: row.label,
      windDirDeg:
        row.windDirDeg !== null && row.windDirDeg !== undefined && Number.isFinite(row.windDirDeg)
          ? Math.round(row.windDirDeg)
          : null,
      sky: row.sky ? row.sky.trim() : null,
      lightning: row.lightning && row.lightning.trim() && row.lightning.trim() !== '—' ? row.lightning.trim() : null,
    };
  });

  const hasPositiveIce = display.snowIce.some((b) => isPositiveAmount(b.iceIn));
  const iceBlocks = hasPositiveIce
    ? display.snowIce
        .filter((b) => isPositiveAmount(b.iceIn))
        .map((b) => ({ label: b.label, iceText: fmtIceAmount(b.iceIn) }))
    : [];

  if (rows.length === 0 && iceBlocks.length === 0) return null;
  return { rows, iceBlocks };
}

function etDayKey(iso: string): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: ET,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(iso));
  const y = parts.find((p) => p.type === 'year')?.value ?? '';
  const m = parts.find((p) => p.type === 'month')?.value ?? '';
  const d = parts.find((p) => p.type === 'day')?.value ?? '';
  return `${y}-${m}-${d}`;
}

function etHour(iso: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: ET,
    hour: 'numeric',
    hour12: false,
  }).formatToParts(new Date(iso));
  return Number(parts.find((p) => p.type === 'hour')?.value ?? 0) % 24;
}

function dayPartOfHour(hour: number): 'am' | 'pm' | 'night' {
  if (hour >= 6 && hour < 12) return 'am';
  if (hour >= 12 && hour < 18) return 'pm';
  return 'night';
}

function parseSlotStartHour(timeLabel?: string): number | null {
  if (!timeLabel) return null;
  const m = timeLabel.trim().match(/^(\d{1,2})\s*([AP])$/i);
  if (!m) return null;
  let h = Number(m[1]) % 12;
  if (m[2].toUpperCase() === 'P') h += 12;
  return h;
}

export type MtnMatrixColumnDetail = {
  windDirDeg: number | null;
  sky: string | null;
  lightning: string | null;
};

/** Align plain mountain-point rows onto ForecastMatrix columns. */
export function alignMtnOverlayToColumns(
  columns: ForecastMatrixColumn[],
  overlay: MtnMatrixOverlay | null | undefined,
): MtnMatrixColumnDetail[] {
  if (!overlay || overlay.rows.length === 0) {
    return columns.map(() => ({ windDirDeg: null, sky: null, lightning: null }));
  }

  const parsed = overlay.rows
    .filter((r): r is MtnMatrixRowInput & { timeIso: string } => Boolean(r.timeIso))
    .map((r) => ({ ...r, dayKey: etDayKey(r.timeIso), hour: etHour(r.timeIso) }));

  return columns.map((col) => {
    const matches = parsed.filter((r) => {
      if (r.dayKey !== col.dayKey) return false;
      if (col.granularity === 'daypart' && col.part) {
        return dayPartOfHour(r.hour) === col.part;
      }
      const start = parseSlotStartHour(col.timeLabel);
      if (start === null) return false;
      const diff = (r.hour - start + 24) % 24;
      return diff >= 0 && diff < 3;
    });

    if (matches.length === 0) {
      return { windDirDeg: null, sky: null, lightning: null };
    }

    const firstWithDeg = matches.find((m) => m.windDirDeg !== null);
    const obscured = matches.find((m) => m.sky && /obscured|in and out of clouds/i.test(m.sky));
    const sky = obscured?.sky ?? matches.find((m) => m.sky)?.sky ?? null;
    const lightning = matches.find((m) => m.lightning)?.lightning ?? null;

    return {
      windDirDeg: firstWithDeg?.windDirDeg ?? null,
      sky,
      lightning,
    };
  });
}

/** True when any snow/ice block in a mountain point forecast has a positive amount. */
export function hasPositiveAccumulation(
  blocks: Array<{ snowIn: MtnAmount; iceIn: MtnAmount }>,
): boolean {
  return blocks.some((b) => isPositiveAmount(b.snowIn) || isPositiveAmount(b.iceIn));
}
