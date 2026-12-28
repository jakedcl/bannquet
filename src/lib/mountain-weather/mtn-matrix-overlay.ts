import { dayPartEt, forecastDayKey, type ForecastMatrixColumn } from '@/lib/mountain-weather/forecast-matrix';
import { buildMtnDisplay, fmtMtnAmount } from '@/lib/mountain-weather/mtn-display';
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
  tempF: number | null;
  windMph: number | null;
  gustMph: number | null;
  windChillF: number | null;
  precipPct: number | null;
};

export type MtnMatrixIceBlock = {
  label: string;
  iceText: string;
};

export type MtnMatrixOverlay = {
  rows: MtnMatrixRowInput[];
  iceBlocks: MtnMatrixIceBlock[];
  office: string;
  elevationFt: number | null;
  issuedAt: string | null;
};

function isPositiveAmount(amount: MtnAmount): boolean {
  if (amount == null) return false;
  if (amount === 'T') return true;
  return Number.isFinite(amount) && amount > 0;
}

function fmtIceAmount(amount: MtnAmount): string {
  if (!isPositiveAmount(amount)) return '—';
  return fmtMtnAmount(amount);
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
      tempF: row.tempF,
      windMph: row.windMph,
      gustMph: row.gustMph,
      windChillF: row.windChillF,
      precipPct: row.precipPct,
    };
  });

  const hasPositiveIce = display.snowIce.some((b) => isPositiveAmount(b.iceIn));
  const iceBlocks = hasPositiveIce
    ? display.snowIce
        .filter((b) => isPositiveAmount(b.iceIn))
        .map((b) => ({ label: b.label, iceText: fmtIceAmount(b.iceIn) }))
    : [];

  if (rows.length === 0 && iceBlocks.length === 0) return null;
  return { rows, iceBlocks, office: result.data.office, elevationFt: display.meta.nwsElevationFt, issuedAt: result.issuedAt ?? null };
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

  const timed = overlay.rows.filter((r): r is MtnMatrixRowInput & { timeIso: string } => Boolean(r.timeIso));

  return columns.map((col) => {
    const matches = timed.filter(
      (r) => forecastDayKey(r.timeIso) === col.dayKey && dayPartEt(r.timeIso) === col.part,
    );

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
