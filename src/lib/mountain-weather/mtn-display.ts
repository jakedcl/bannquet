import { formatMtnHourEt, addHoursUtc } from '@/lib/mountain-weather/parse/mtn-time';
import type {
  MtnAmount,
  MtnEnhancedPeriod,
  MtnPointBundle,
  MtnStandardPoint,
} from '@/lib/mountain-weather/mtn-point-types';

export type MtnHourlyDisplayRow = MtnEnhancedPeriod & {
  gustMph: number | null;
  lightning: string | null;
};

export type MtnAccumBlock = {
  label: string;
  snowIn: MtnAmount;
  iceIn: MtnAmount;
};

export type MtnDisplayMeta = {
  showGust: boolean;
  showIce: boolean;
  showLightning: boolean;
  showSnowBlocks: boolean;
  nwsElevationFt: number | null;
  issuedLine: string | null;
};

function tabularSlot(index: number): number {
  return Math.floor(index / 3);
}

/** unstable_cache serializes Dates to strings — coerce before calling Date methods. */
function asCycleStart(raw: Date | string | null | undefined): Date | null {
  if (raw == null) return null;
  const d = raw instanceof Date ? raw : new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

function mergeFromStandard(
  hourly: MtnEnhancedPeriod[],
  standard: MtnStandardPoint | null,
): MtnHourlyDisplayRow[] {
  const tabular = standard?.tabular ?? [];
  return hourly.map((row, index) => {
    const slot = tabular[tabularSlot(index)];
    return {
      ...row,
      gustMph: row.gustMph ?? slot?.gustMph ?? null,
      lightning: slot?.lightning ?? null,
    };
  });
}

function snowIceBlocks(bundle: MtnPointBundle): MtnAccumBlock[] {
  const enhanced = bundle.enhanced;
  const standard = bundle.standard;
  const snow =
    enhanced?.snowBlocks ??
    standard?.snowBlocks ??
    [];
  const ice =
    enhanced?.iceBlocks ??
    standard?.iceBlocks ??
    [];
  const count = Math.max(snow.length, ice.length);
  if (count === 0) return [];
  const start = asCycleStart(enhanced?.cycleStart ?? null);
  const blocks: MtnAccumBlock[] = [];
  for (let i = 0; i < count; i++) {
    const label = start
      ? formatMtnHourEt(addHoursUtc(start, i * 6))
      : standard?.snowBlockLabels?.[i] ?? `+${i * 6}h`;
    blocks.push({
      label,
      snowIn: snow[i] ?? null,
      iceIn: ice[i] ?? null,
    });
  }
  return blocks;
}

export function buildMtnDisplay(bundle: MtnPointBundle): {
  meta: MtnDisplayMeta;
  hourly: MtnHourlyDisplayRow[];
  snowIce: MtnAccumBlock[];
} {
  const stdTab = bundle.standard?.tabular ?? [];
  const hourlyRaw = bundle.enhanced?.hourly ?? [];
  let hourly: MtnHourlyDisplayRow[];
  if (hourlyRaw.length > 0) {
    hourly = mergeFromStandard(hourlyRaw, bundle.standard);
  } else if (bundle.standard?.tabular.length) {
    hourly = bundle.standard.tabular.map((row) => ({
      time: new Date(NaN),
      label: row.label,
      tempF: row.tempF,
      windDirDeg: null,
      windDir: row.windDir,
      windMph: row.windMph,
      gustMph: row.gustMph,
      sky: row.sky,
      windChillF: row.windChillF,
      precipPct: row.precipPct,
      lightning: row.lightning,
    }));
  } else {
    hourly = [];
  }

  const showGust =
    hourly.some((r) => r.gustMph !== null) || stdTab.some((r) => r.gustMph !== null);
  const snowIce = snowIceBlocks(bundle);
  const showIce =
    snowIce.some((b) => b.iceIn !== null) ||
    (bundle.enhanced?.iceBlocks?.length ?? 0) > 0 ||
    (bundle.standard?.iceBlocks?.length ?? 0) > 0;
  const showLightning =
    stdTab.some((r) => r.lightning !== null) || hourly.some((r) => r.lightning !== null);
  const showSnowBlocks = snowIce.some((b) => b.snowIn !== null);

  const nwsElevationFt =
    bundle.standard?.elevationFt ?? bundle.enhanced?.elevationFt ?? null;
  const issuedLine = bundle.standard?.issuedLine ?? null;

  return {
    meta: {
      showGust,
      showIce,
      showLightning,
      showSnowBlocks,
      nwsElevationFt,
      issuedLine,
    },
    hourly,
    snowIce,
  };
}

export function fmtMtnAmount(value: MtnAmount, suffix = '"'): string {
  if (value === null || value === undefined) return '—';
  if (value === 'T') return 'Trace';
  return `${value}${suffix}`;
}

export function fmtMtnLightning(value: string | null): string {
  if (!value || value === 'NR') return '—';
  return value;
}

/** NWS mountain point lightning risk codes (NR = no risk; see weather.gov/aly/mountain legend). */
export function mtnLightningShowsRisk(value: string | null | undefined): boolean {
  if (!value) return false;
  const code = value.trim().toUpperCase();
  return code.length > 0 && code !== 'NR' && code !== '—';
}

/** Plain wording when {@link mtnLightningShowsRisk} is true. */
export function fmtMtnLightningRisk(value: string | null): string {
  if (!value) return '—';
  const code = value.trim().toUpperCase();
  const map: Record<string, string> = {
    LO: 'Low',
    MD: 'Moderate',
    HI: 'High',
  };
  if (map[code]) return map[code];
  return value.trim();
}

/** Summit "in clouds" row for the place forecast matrix. */
export function fmtMtnInClouds(sky: string | null | undefined): string {
  if (!sky || !sky.trim()) return '—';
  const raw = sky.trim();
  const key = raw.toUpperCase();
  if (key === 'IO' || /in and out of clouds/i.test(raw)) return 'Partly';
  if (key === 'OB' || /^obscured$/i.test(raw)) return 'Yes';
  if (key === 'AB' || /^above(\s+the\s+clouds)?$/i.test(raw)) return 'No';
  const pct = raw.match(/^(\d+)\s*%\s*sky cover$/i);
  if (pct) {
    const n = Number(pct[1]);
    if (!Number.isFinite(n)) return '—';
    if (n >= 90) return 'Yes';
    if (n <= 25) return 'No';
    return 'Partly';
  }
  if (/obscured/i.test(raw)) return 'Yes';
  if (/above/i.test(raw) && !/in and out/i.test(raw)) return 'No';
  if (/in and out/i.test(raw)) return 'Partly';
  return '—';
}
