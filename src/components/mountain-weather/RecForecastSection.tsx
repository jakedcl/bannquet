import { ForecastCollapsibleSection } from '@/components/mountain-weather/ForecastPanel';
import type { ForecastPanelMeta } from '@/lib/mountain-weather/forecast-panel';
import { NotInIssuanceNote } from '@/components/mountain-weather/NotInIssuanceNote';
import { SourceErrorNote } from '@/components/mountain-weather/SourceErrorNote';
import { SourceHeaderCredit, SourceReceipt } from '@/components/mountain-weather/kit';
import { tidyLabel } from '@/lib/mountain-weather/format-display';
import type { RecPlaceSlice } from '@/lib/mountain-weather/rec-types';
import type { SourceResult } from '@/lib/mountain-weather/source-types';
import type { RecOffice } from '@/lib/mountain-weather/rec-types';
import {
  NWS_REC_ALY_DEF,
  NWS_REC_BTV_DEF,
  NWS_REC_CAR_DEF,
  NWS_REC_GYX_DEF,
} from '@/lib/mountain-weather/registry';
import type { SourceDef } from '@/lib/mountain-weather/source-types';

const OFFICE_DEF: Record<'BTV' | 'ALY' | 'GYX' | 'CAR', SourceDef> = {
  BTV: NWS_REC_BTV_DEF,
  ALY: NWS_REC_ALY_DEF,
  GYX: NWS_REC_GYX_DEF,
  CAR: NWS_REC_CAR_DEF,
};

function recSourceDef(office: RecOffice): SourceDef {
  if (office in OFFICE_DEF) return OFFICE_DEF[office as keyof typeof OFFICE_DEF];
  return {
    id: `nws-${office.toLowerCase()}-rec`,
    org: `National Weather Service ${office}`,
    kind: 'forecast',
    terms: 'reuse-ok',
    url: `https://api.weather.gov/products/types/REC/locations/${office}`,
    ttlSeconds: 1800,
    expectedEveryHours: 6,
  };
}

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

/** "Recreation forecast for summits above 4000 feet in ..." -> "Summits above 4000 feet in ...". */
function recArea(title: string | null | undefined): string {
  const t = tidyLabel(title) ?? '';
  const rest = t.replace(/^recreation(al)? forecast for\s+/i, '');
  return rest.charAt(0).toUpperCase() + rest.slice(1);
}

const PANEL_TITLE = "Forecaster's mountain forecast";

function recMeta(result: SourceResult<RecPlaceSlice>, def: SourceDef | null, detail?: string): ForecastPanelMeta {
  return {
    product: 'Recreation Forecast (REC)',
    org: def?.org ?? 'National Weather Service',
    description: 'Written mountain recreation outlook from the forecasters',
    issuedAt: result.issuedAt,
    verb: 'issued',
    detail,
  };
}

/** One REC slice. In a group (several elevation bands), titled by its band; alone, by the panel title. */
function RecBlock({ result, inGroup = false }: { result: SourceResult<RecPlaceSlice>; inGroup?: boolean }) {
  const def = result.data ? recSourceDef(result.data.office) : null;

  if (result.status === 'not-in-issuance') {
    return (
      <ForecastCollapsibleSection
        title={PANEL_TITLE}
        meta={recMeta(result, def, 'Not in this issuance')}
      >
        <NotInIssuanceNote
          label="Recreation forecast (REC)"
          href={result.sourceUrl ?? def?.url ?? 'https://api.weather.gov/'}
          latestIssuanceEt={formatEt(result.issuedAt)}
        />
      </ForecastCollapsibleSection>
    );
  }

  if (result.status === 'error' || !result.data) {
    return (
      <ForecastCollapsibleSection title={PANEL_TITLE} meta={recMeta(result, def)} subtitleExtra="could not load">
        <SourceErrorNote
          label="Recreation forecast (REC)"
          href={result.sourceUrl ?? (def?.url ?? 'https://api.weather.gov/')}
        />
      </ForecastCollapsibleSection>
    );
  }

  const data = result.data;
  const section = data.section;
  const title = data.matchedSectionTitle ?? section.theTitle ?? section.ellipsisTitle ?? section.zoneHeader ?? data.sectionMatch;
  const bandDetail = [
    inGroup ? undefined : recArea(title),
    data.nearbyLabel && !/feet|ft/i.test(title ?? '') ? data.nearbyLabel : undefined,
    data.notInLatestIssuance ? 'earlier issue' : undefined,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <ForecastCollapsibleSection
      title={inGroup ? recArea(title) : PANEL_TITLE}
      meta={recMeta(result, def, bandDetail || undefined)}
      defaultOpen
    >
      {data.notInLatestIssuance ? (
        <p className="mb-2 text-xs text-ink-2">
          Not in latest bulletin ({formatEt(data.latestIssuanceTime)} ET). Showing{' '}
          {formatEt(result.issuedAt)} ET instead.
        </p>
      ) : null}
      <div className="space-y-3 text-sm">
        {section.periods.length > 0 ? (
          <ul className="space-y-2">
            {section.periods.map((period) => (
              <li key={period.name}>
                <p className="font-bold">{period.name}</p>
                {/* Bulletins wrap at 66 columns; join those lines so the text reflows on a phone. */}
                <p className="text-ink">{period.text.replace(/\s*\n\s*/g, ' ')}</p>
              </li>
            ))}
          </ul>
        ) : null}
        {section.bands.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="min-w-full border border-hairline text-xs">
              <thead className="bg-surface">
                <tr className="text-left uppercase tracking-wide">
                  <th className="px-2 py-1">Period</th>
                  <th className="px-2 py-1">Fields</th>
                </tr>
              </thead>
              <tbody>
                {section.bands.map((band) => (
                  <tr key={band.label} className="border-t border-hairline">
                    <td className="whitespace-nowrap px-2 py-1 font-bold">{band.label}</td>
                    <td className="px-2 py-1">
                      <ul>
                        {Object.entries(band.fields).map(([key, value]) => (
                          <li key={key}>
                            <span className="font-bold">{key}:</span> {value ?? '—'}
                          </li>
                        ))}
                      </ul>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        <SourceReceipt
          org={def?.org ?? `National Weather Service ${data.office}`}
          product="Recreation Forecast (REC)"
          at={result.issuedAt}
          status={result.status}
          expectedEveryHours={def?.expectedEveryHours}
          href={result.sourceUrl}
        />
      </div>
    </ForecastCollapsibleSection>
  );
}

function RecHeaderCredit({ result }: { result: SourceResult<RecPlaceSlice> }) {
  if (!result.data) return null;
  const def = recSourceDef(result.data.office);
  return (
    <SourceHeaderCredit
      org={def.org}
      at={result.issuedAt}
      status={result.status}
      expectedEveryHours={def.expectedEveryHours}
      href={result.sourceUrl}
    />
  );
}

function RecWrittenBody({ result }: { result: SourceResult<RecPlaceSlice> }) {
  if (!result.data) return null;
  const data = result.data;
  const section = data.section;

  return (
    <>
      {data.notInLatestIssuance ? (
        <p className="mb-2 text-xs text-ink-2">
          Not in latest bulletin ({formatEt(data.latestIssuanceTime)} ET). Showing{' '}
          {formatEt(result.issuedAt)} ET instead.
        </p>
      ) : null}
      <div className="space-y-2 text-meta leading-snug">
        {section.periods.length > 0 ? (
          <ul className="space-y-1.5">
            {section.periods.map((period) => (
              <li key={period.name}>
                <p className="font-bold text-ink">{period.name}</p>
                <p className="text-ink">{period.text.replace(/\s*\n\s*/g, ' ')}</p>
              </li>
            ))}
          </ul>
        ) : null}
        {section.bands.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="min-w-full border border-hairline text-xs">
              <thead className="bg-surface">
                <tr className="text-left uppercase tracking-wide">
                  <th className="px-2 py-1">Period</th>
                  <th className="px-2 py-1">Fields</th>
                </tr>
              </thead>
              <tbody>
                {section.bands.map((band) => (
                  <tr key={band.label} className="border-t border-hairline">
                    <td className="whitespace-nowrap px-2 py-1 font-bold">{band.label}</td>
                    <td className="px-2 py-1">
                      <ul>
                        {Object.entries(band.fields).map(([key, value]) => (
                          <li key={key}>
                            <span className="font-bold">{key}:</span> {value ?? '—'}
                          </li>
                        ))}
                      </ul>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>
    </>
  );
}

/** Flat REC narrative for the unified Forecast dashboard (no collapsible chrome). */
export function RecWrittenForecastFlat({ results }: { results: SourceResult<RecPlaceSlice>[] | null | undefined }) {
  if (!results?.length) return null;
  const ok = results.filter(
    (r) => r.status !== 'error' && r.data && (r.data.section.periods.length > 0 || r.data.section.bands.length > 0),
  );
  if (ok.length === 0) return null;

  const anchor = ok[0];
  // Bands normally come from one bulletin and share one credit; if they don't, each band shows its own.
  const sharedCredit = ok.every(
    (r) =>
      r.data?.office === anchor.data?.office &&
      r.issuedAt === anchor.issuedAt &&
      r.sourceUrl === anchor.sourceUrl &&
      r.status === anchor.status,
  );

  return (
    <div className="space-y-2 px-2.5 py-2 sm:px-3 sm:py-2.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
        <h3 className="font-heading text-tag font-bold uppercase tracking-wide text-ink-2">{PANEL_TITLE}</h3>
        {sharedCredit ? <RecHeaderCredit result={anchor} /> : null}
      </div>
      {ok.length === 1 ? (
        <RecWrittenBody result={ok[0]} />
      ) : (
        <div className="space-y-6">
          {ok.map((result, idx) => {
            const title =
              result.data?.matchedSectionTitle ??
              result.data?.section.theTitle ??
              result.data?.section.ellipsisTitle ??
              result.data?.section.zoneHeader ??
              result.data?.sectionMatch;
            return (
              <div key={`${result.data?.sectionMatch ?? 'band'}-${idx}`}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                  <h4 className="text-sm font-bold">{recArea(title)}</h4>
                  {sharedCredit ? null : <RecHeaderCredit result={result} />}
                </div>
                <div className="mt-2">
                  <RecWrittenBody result={result} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function RecForecastSection({ results }: { results: SourceResult<RecPlaceSlice>[] | null }) {
  if (!results || results.length === 0) return null;
  if (results.length === 1) return <RecBlock result={results[0]} />;
  // Several elevation bands (GYX summits and 2,500-4,000 ft): one panel, one block per band.
  const anchor = results.find((r) => r.data) ?? results[0];
  const def = anchor.data ? recSourceDef(anchor.data.office) : null;
  return (
    <ForecastCollapsibleSection
      title={PANEL_TITLE}
      meta={recMeta(anchor, def, `${results.length} elevation bands`)}
    >
      <div className="space-y-2">
        {results.map((result, idx) => (
          <RecBlock key={`${result.data?.sectionMatch ?? 'err'}-${idx}`} result={result} inGroup />
        ))}
      </div>
    </ForecastCollapsibleSection>
  );
}
