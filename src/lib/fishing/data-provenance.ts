/** How a fishing value was produced — labels match docs/fishing-data-provenance.md. */
export type FishingDataKind =
  | 'Measured' // a live instrument reading, with station and time
  | 'Predicted' // NOAA tide predictions: astronomical/harmonic, not weather
  | 'Forecast' // NWS forecasts (marine zone, point)
  | 'Curated' // hand-checked from agency pages, with the date checked
  | 'Calculated'
  | 'Estimated'
  | 'Official schedule'

export const GITHUB_PROVENANCE_DOC =
  'https://github.com/jakedcl/bannquet/blob/main/docs/fishing-data-provenance.md'

/** Shown beside flow High/Normal/Low verdicts (USGS daily median for this calendar day). */
export const FLOW_VERDICT_NOTE = 'Compared with the typical flow for this date (USGS).'

export type FishingProvenanceInput = {
  kind: FishingDataKind
  source: string
  stationId?: string | null
  stationName?: string | null
  milesAway?: number | null
  /** ISO-8601 or NOAA lst_ldt stamp; formatted for display when possible. */
  asOf?: string | null
}

function formatAsOf(asOf: string): string {
  const trimmed = asOf.trim()
  if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/.test(trimmed)) {
    return trimmed.replace('T', ' ')
  }
  const parsed = Date.parse(trimmed)
  if (Number.isFinite(parsed)) {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      timeZoneName: 'short',
    }).format(parsed)
  }
  return trimmed
}

/** One short provenance line for UI (type · source · station · as-of). */
export function formatFishingProvenance(input: FishingProvenanceInput): string {
  const parts: string[] = [input.kind, input.source]
  if (input.stationId) {
    const name = input.stationName?.trim()
    parts.push(name ? `${name} (${input.stationId})` : `Station ${input.stationId}`)
  } else if (input.stationName?.trim()) {
    parts.push(input.stationName.trim())
  }
  if (input.milesAway != null && input.milesAway >= 0.5) {
    parts.push(`~${input.milesAway} mi away`)
  }
  if (input.asOf?.trim()) {
    parts.push(input.kind === 'Curated' ? `last checked ${input.asOf.trim()}` : `as of ${formatAsOf(input.asOf)}`)
  }
  return parts.join(' · ')
}

export function coopsWaterProvenance(reading: {
  stationId: string
  stationName: string
  at: string
  milesAway: number | null
}): FishingProvenanceInput {
  return {
    kind: 'Measured',
    source: 'NOAA CO-OPS',
    stationId: reading.stationId,
    stationName: reading.stationName,
    milesAway: reading.milesAway,
    asOf: reading.at,
  }
}

export function coopsWindProvenance(reading: {
  stationId: string
  stationName: string
  at: string
  milesAway: number | null
}): FishingProvenanceInput {
  return coopsWaterProvenance(reading)
}

export function coopsHarborMetProvenance(reading: {
  stationId: string
  stationName: string
  at: string | null
  milesAway: number | null
}): FishingProvenanceInput {
  return {
    kind: 'Measured',
    source: 'NOAA CO-OPS PORTS meteorology',
    stationId: reading.stationId,
    stationName: reading.stationName,
    milesAway: reading.milesAway,
    asOf: reading.at,
  }
}

export function coopsWaterLevelObservedProvenance(reading: {
  stationId: string
  stationName: string
  at: string | null
  milesAway: number | null
  datum: string
}): FishingProvenanceInput {
  return {
    kind: 'Measured',
    source: `NOAA CO-OPS water level (${reading.datum})`,
    stationId: reading.stationId,
    stationName: reading.stationName,
    milesAway: reading.milesAway,
    asOf: reading.at,
  }
}

export function coopsWaterLevelPredictedProvenance(stationId: string, stationName: string): FishingProvenanceInput {
  return {
    kind: 'Predicted',
    source: 'NOAA CO-OPS tide predictions at observation time',
    stationId,
    stationName,
  }
}

export function tidePredictionProvenance(stationId: string, stationName?: string): FishingProvenanceInput {
  return {
    kind: 'Predicted',
    source: 'NOAA CO-OPS tide predictions',
    stationId,
    stationName: stationName ?? null,
  }
}

export function tideNowCurveProvenance(estimated: boolean, stationId: string): FishingProvenanceInput {
  return {
    kind: estimated ? 'Estimated' : 'Calculated',
    source: estimated
      ? 'Half-cosine between predicted highs and lows (Bannquet)'
      : 'Interpolated from NOAA 30-min tide predictions',
    stationId,
  }
}

export function usgsFlowProvenance(site: string, asOf: string | null, name?: string | null): FishingProvenanceInput {
  return {
    kind: 'Measured',
    source: 'USGS Water Data',
    stationId: site,
    stationName: name ?? null,
    asOf,
  }
}

export function usgsTrendProvenance(): FishingProvenanceInput {
  return {
    kind: 'Calculated',
    source: 'USGS flow now minus ~24h earlier (Bannquet)',
  }
}

export function usgsVerdictProvenance(): FishingProvenanceInput {
  return {
    kind: 'Calculated',
    source: 'flowVerdict — flow ÷ USGS daily median (p50) for this month/day',
  }
}

export function nwsMarineProvenance(zoneName: string): FishingProvenanceInput {
  return {
    kind: 'Forecast',
    source: `NWS marine zone (${zoneName})`,
  }
}

export function nwsPointForecastProvenance(): FishingProvenanceInput {
  return {
    kind: 'Forecast',
    source: 'National Weather Service',
  }
}

/** Hand-checked rules or advisories. `checked` is the date they were last compared with the agency page. */
export function curatedProvenance(source: string, checked: string): FishingProvenanceInput {
  return {
    kind: 'Curated',
    source,
    asOf: checked,
  }
}

export function solunarProvenance(): FishingProvenanceInput {
  return {
    kind: 'Calculated',
    source: 'Sun/moon astronomy (Bannquet sky.ts)',
  }
}