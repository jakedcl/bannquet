import { ForecastCollapsibleSection } from '@/components/mountain-weather/ForecastPanel';
import type { ForecastPanelMeta } from '@/lib/mountain-weather/forecast-panel';
import { NotInIssuanceNote } from '@/components/mountain-weather/NotInIssuanceNote';
import { SourceErrorNote } from '@/components/mountain-weather/SourceErrorNote';
import { SourceReceipt } from '@/components/mountain-weather/kit';
import { tidyLabel } from '@/lib/mountain-weather/format-display';
import type { AllLocationsPlaceSlice } from '@/lib/mountain-weather/all-locations-types';
import { defaultResumeHint } from '@/lib/mountain-weather/parse/seasonal-off';
import {
  NWS_ALL_LOCATIONS_CAR_DEF,
  NWS_ALL_LOCATIONS_GYX_DEF,
} from '@/lib/mountain-weather/registry';
import type { SourceResult } from '@/lib/mountain-weather/source-types';

const OFFICE_DEF = {
  GYX: NWS_ALL_LOCATIONS_GYX_DEF,
  CAR: NWS_ALL_LOCATIONS_CAR_DEF,
} as const;

function formatEt(value: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString('en-US', {
    timeZone: 'America/New_York',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function allLocationsMeta(
  result: SourceResult<AllLocationsPlaceSlice>,
  def: (typeof OFFICE_DEF)[keyof typeof OFFICE_DEF] | null,
  detail?: string,
): ForecastPanelMeta {
  return {
    product: 'allLocations map narrative',
    org: def?.org ?? 'National Weather Service',
    description: 'Forecaster-written mountain text from the office map file',
    issuedAt: result.issuedAt,
    verb: 'updated',
    detail,
  };
}

function AllLocationsBlock({ result }: { result: SourceResult<AllLocationsPlaceSlice> }) {
  const def = result.data ? OFFICE_DEF[result.data.office] : null;
  const seasonal = result.status === 'seasonal-off';

  if (result.status === 'not-in-issuance') {
    return (
      <ForecastCollapsibleSection
        title="Forecaster's mountain forecast (map file)"
        meta={allLocationsMeta(result, def, 'Not in this issuance')}
      >
        <NotInIssuanceNote
          label="allLocations narrative"
          href={result.sourceUrl ?? def?.url ?? 'https://www.weather.gov/'}
          latestIssuanceEt={formatEt(result.issuedAt)}
        />
      </ForecastCollapsibleSection>
    );
  }

  if (result.status === 'error' || !result.data) {
    return (
      <ForecastCollapsibleSection
        title="Forecaster's mountain forecast (map file)"
        meta={allLocationsMeta(result, def)}
        subtitleExtra="unavailable"
      >
        <SourceErrorNote label="allLocations narrative" href={result.sourceUrl ?? def?.url ?? 'https://www.weather.gov/'} />
      </ForecastCollapsibleSection>
    );
  }

  const { marker, loc, bandLabel } = result.data;
  const detail = [tidyLabel(loc), bandLabel, seasonal ? 'off season' : null].filter(Boolean).join(' · ');

  return (
    <ForecastCollapsibleSection
      title="Forecaster's mountain forecast (map file)"
      meta={allLocationsMeta(result, def, detail || undefined)}
      defaultOpen={!seasonal}
    >
      <div className="space-y-2 text-sm">
        {seasonal ? (
          <p className="border border-hairline bg-surface p-2 text-xs font-bold">
            {defaultResumeHint(marker.type)}
            {result.issuedAt ? ` Last file update ${formatEt(result.issuedAt)} ET.` : ''}
            {marker.seasonalMessage ? ` ${marker.seasonalMessage}` : null}
          </p>
        ) : (
          <p className="whitespace-pre-wrap text-ink">{marker.narrative || '—'}</p>
        )}
        <SourceReceipt
          org={def?.org ?? 'National Weather Service'}
          product={`allLocations map file${marker.lat !== null && marker.lon !== null ? ` · point ${marker.lat}, ${marker.lon}` : ''}`}
          at={result.issuedAt}
          verb="updated"
          status={result.status}
          expectedEveryHours={def?.expectedEveryHours}
          href={result.sourceUrl ?? def?.url ?? 'https://www.weather.gov/'}
        />
      </div>
    </ForecastCollapsibleSection>
  );
}

export function AllLocationsSection({ results }: { results: SourceResult<AllLocationsPlaceSlice>[] | null }) {
  if (!results || results.length === 0) return null;
  return (
    <>
      {results.map((result, idx) => (
        <AllLocationsBlock key={`${result.data?.loc ?? 'err'}-${idx}`} result={result} />
      ))}
    </>
  );
}

/** Narratives only — for compact forecast-dashboard drawers. */
export function AllLocationsNarrativeList({ results }: { results: SourceResult<AllLocationsPlaceSlice>[] | null }) {
  if (!results?.length) return null;
  const ok = results.filter(
    (r) => r.data && r.status !== 'error' && r.status !== 'not-in-issuance' && r.status !== 'seasonal-off',
  );
  if (!ok.length) return null;

  return (
    <div className="space-y-4 text-sm">
      {ok.map((result, idx) => {
        const def = result.data ? OFFICE_DEF[result.data.office] : null;
        const { marker, loc, bandLabel } = result.data!;
        const detail = [tidyLabel(loc), bandLabel].filter(Boolean).join(' · ');
        return (
          <div key={`${loc ?? 'loc'}-${idx}`} className="space-y-2">
            {detail ? <p className="text-xs font-bold text-ink-2">{detail}</p> : null}
            <p className="whitespace-pre-wrap text-ink">{marker.narrative || '—'}</p>
            <SourceReceipt
              org={def?.org ?? 'National Weather Service'}
              product={`allLocations map file${marker.lat !== null && marker.lon !== null ? ` · point ${marker.lat}, ${marker.lon}` : ''}`}
              at={result.issuedAt}
              verb="updated"
              status={result.status}
              expectedEveryHours={def?.expectedEveryHours}
              href={result.sourceUrl ?? def?.url ?? 'https://www.weather.gov/'}
            />
          </div>
        );
      })}
    </div>
  );
}
