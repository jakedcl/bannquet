import type { ReactNode } from 'react';
import { Notice } from '@/components/hub/Notice';
import { AvgForecastSection } from '@/components/mountain-weather/AvgForecastSection';
import { MansfieldPackSection } from '@/components/mountain-weather/MansfieldPackSection';
import { DANGER_COLORS } from '@/components/mountain-weather/kit';
import type { PlaceAvalancheData } from '@/lib/mountain-weather/read-place-avalanche';
import type { PlaceSnowData } from '@/lib/mountain-weather/snow-types';
import {
  bestSnowGroundForHeader,
  formatSnowAgeAgo,
  groupSnowGround,
  snowGroundReadingLine,
  snowRowCompactMeta,
  sortedSnowGroundReporting,
} from '@/lib/mountain-weather/snow-place-ground';
import {
  avalancheSnowHeaderBadge,
  placeHasAvalancheForecastTab,
} from '@/lib/mountain-weather/avalanche-display';
import type { readAvgForPlace } from '@/lib/mountain-weather/read-place-avg';
import type { readMansfieldPack } from '@/lib/mountain-weather/read-mansfield-pack';
import { NOHRSC_STATION_SNOWDEPTH_DEF } from '@/lib/mountain-weather/readers/nohrsc-station-snowdepth';
import { LOCAL_SNOW_RADIUS_MI } from '@/lib/mountain-weather/local-snow-reports';
import { formatEt } from '@/lib/mountain-weather/format-display';
import { iemLsrSnowSourceDef } from '@/lib/mountain-weather/readers/iem-lsr-snow';
import { nwsPnsSourceDef } from '@/lib/mountain-weather/readers/nws-pns-latest';
import { SourceReceipt } from '@/components/mountain-weather/kit';
import { FlatCollapsible } from '@/components/mountain-weather/FlatCollapsible';
import { SeeMoreToggle } from '@/components/mountain-weather/SeeMoreToggle';
import { SnowAvalanchePlacePanel } from '@/components/mountain-weather/SnowAvalanchePlacePanel';
import { stationPagePath } from '@/lib/mountain-weather/station-links';

const COCORAHS_MAPS_URL = 'https://maps.cocorahs.org/';
import { NOHRSC_NE_INDEX_DEF } from '@/lib/mountain-weather/readers/nohrsc-northeast-images';
import { NERFC_SNOW_OPS_DEF } from '@/lib/mountain-weather/readers/nerfc-snow-ops';
import { WPC_SNOW_PAGE_URL } from '@/lib/mountain-weather/readers/wpc-pwpf-snow';

type AvgRows = Awaited<ReturnType<typeof readAvgForPlace>>;
type Mansfield = Awaited<ReturnType<typeof readMansfieldPack>>;
type LsrSnowEvent = PlaceSnowData['lsrSnow'][number];

/** Default storm-report list length on place Snow tabs. */
const STORM_REPORT_CAP = 5;

function StormReportRow({ e }: { e: LsrSnowEvent }) {
  return (
    <li className="py-2 first:pt-0">
      <span className="font-bold">
        {e.magnitude ?? '—'} {e.unit ?? ''}
      </span>{' '}
      · {e.city ?? '—'}
      <span className="block text-caption text-ink-2">
        {e.distanceMi?.toFixed(1) ?? '—'} mi · {formatEt(e.valid)}
      </span>
    </li>
  );
}

function StormReportsList({ reports }: { reports: PlaceSnowData['lsrSnow'] }) {
  const preview = reports.slice(0, STORM_REPORT_CAP);
  const rest = reports.slice(STORM_REPORT_CAP);
  return (
    <>
      <ul className="divide-y divide-hairline text-sm">
        {preview.map((e) => (
          <StormReportRow key={e.id} e={e} />
        ))}
      </ul>
      {rest.length > 0 ? (
        <details className="mt-2 text-sm">
          <summary className="cursor-pointer text-caption font-bold text-ink-2">Show all ({reports.length})</summary>
          <ul className="mt-2 divide-y divide-hairline border-t border-hairline pt-2">
            {rest.map((e) => (
              <StormReportRow key={e.id} e={e} />
            ))}
          </ul>
        </details>
      ) : null}
    </>
  );
}

function SnowAvalancheHeaderLine({ avy }: { avy: NonNullable<ReturnType<typeof avalancheSnowHeaderBadge>> }) {
  const inner =
    avy.dangerLevel != null && avy.dangerLevel >= 1 && avy.dangerLevel <= 5 ? (
      <span className="inline-flex items-center gap-1.5 text-sm font-bold">
        <span
          className="h-2 w-2 shrink-0 rounded-full border border-ink/20"
          style={{ backgroundColor: DANGER_COLORS[avy.dangerLevel] }}
          aria-hidden
        />
        <span className={avy.dangerLevel >= 4 ? 'text-danger' : 'text-ink'}>{avy.label}</span>
      </span>
    ) : (
      <span className="text-sm font-bold text-ink-2">{avy.label}</span>
    );

  if (avy.href) {
    return (
      <a href={avy.href} className="no-underline hover:underline" target="_blank" rel="noopener noreferrer">
        {inner}
      </a>
    );
  }
  return inner;
}

const SNOW_PREVIEW = 3;

function MeasuredRowList({ rows }: { rows: ReturnType<typeof sortedSnowGroundReporting> }) {
  return (
    <ul className="divide-y divide-hairline">
      {rows.map((row) => {
        const age = formatSnowAgeAgo(row.ageMinutes);
        const faded = row.stale ? 'opacity-60' : '';
        const titleHref = row.href ?? stationPagePath(row.stationId);
        return (
          <li key={row.dedupeKey} className="px-2.5 py-2.5 first:pt-3 last:pb-3 sm:px-3">
            <a href={titleHref} className="text-sm font-bold leading-tight underline">
              {row.name}
            </a>
            <p className="mt-0.5 text-caption leading-tight text-ink-2">{snowRowCompactMeta(row)}</p>
            <p className={`mt-1 text-base font-bold tabular-nums leading-tight ${faded}`}>{snowGroundReadingLine(row)}</p>
            {age ? <p className="mt-1 text-caption text-ink-2">{age}</p> : null}
          </li>
        );
      })}
    </ul>
  );
}

function MeasuredRows({ data }: { data: PlaceSnowData }) {
  const rows = sortedSnowGroundReporting(data.onTheGround);
  if (!rows.length) {
    return (
      <Notice>
        No recent snow reports near here.{' '}
        <a href={data.nohrscTableUrl ?? NOHRSC_STATION_SNOWDEPTH_DEF.url} className="font-bold underline" target="_blank" rel="noopener noreferrer">
          NOHRSC table ›
        </a>
      </Notice>
    );
  }
  const preview = rows.slice(0, SNOW_PREVIEW);
  const rest = rows.slice(SNOW_PREVIEW);
  return (
    <SeeMoreToggle
      moreLabel={rest.length > 0 ? `See more snow stations (${rest.length})` : 'See more snow stations'}
      hidden={rest.length > 0 ? <MeasuredRowList rows={rest} /> : null}
    >
      <MeasuredRowList rows={preview} />
    </SeeMoreToggle>
  );
}

function SnowLinksChips({ data }: { data: PlaceSnowData }) {
  const chips = [
    ...data.stakes.map((stake) => ({ key: stake.id, label: stake.title, href: stake.href })),
    { key: 'winter', label: `Winter (${data.office})`, href: data.winterPageUrl },
    { key: 'wssi', label: 'Storm impact', href: data.wssiUrl },
    { key: 'nohrsc', label: 'Snow depth table', href: data.nohrscTableUrl ?? NOHRSC_STATION_SNOWDEPTH_DEF.url },
    { key: 'cocorahs', label: 'CoCoRaHS', href: COCORAHS_MAPS_URL },
    { key: 'nohrsc-model', label: 'NOHRSC maps', href: NOHRSC_NE_INDEX_DEF.url },
    { key: 'nerfc', label: 'NERFC snow', href: NERFC_SNOW_OPS_DEF.url },
    { key: 'wpc', label: 'WPC snow', href: WPC_SNOW_PAGE_URL },
  ];
  return (
    <div className="flex flex-wrap gap-2 border-t border-hairline p-3 sm:p-4">
      {chips.map((c) => (
        <a key={c.key} href={c.href} className="chip no-underline" target="_blank" rel="noopener noreferrer">
          {c.label}
        </a>
      ))}
    </div>
  );
}

function StormReportsCompact({ data }: { data: PlaceSnowData }) {
  const lsrDef = iemLsrSnowSourceDef(data.office);
  const pnsDef = nwsPnsSourceDef(data.office);
  if (!data.lsrSnow.length && !data.pns) return null;
  return (
    <div className="mt-4 space-y-3">
      {data.lsrSnow.length ? (
        <FlatCollapsible title={`Storm reports (${data.lsrSnow.length})`} subtitle={`Within ${LOCAL_SNOW_RADIUS_MI} mi`} defaultOpen={false}>
          <StormReportsList reports={data.lsrSnow} />
          <SourceReceipt org={lsrDef.org} product="Local Storm Reports" href={lsrDef.url} />
        </FlatCollapsible>
      ) : null}
      {data.pns ? (
        <FlatCollapsible title="Office snowfall bulletin" defaultOpen={false}>
          <ul className="divide-y divide-hairline text-sm">
            {data.pns.parsedLines.slice(0, 20).map((line, i) => (
              <li key={i} className="py-1.5">
                <span className="font-bold">{line.amount}</span> · {line.location}
              </li>
            ))}
          </ul>
          <SourceReceipt org={pnsDef.org} product="PNS" at={data.pns.issuanceTime} href={pnsDef.url} />
        </FlatCollapsible>
      ) : null}
    </div>
  );
}

/** Unified snow dashboard for the Snow tab. */
export function SnowDashboardCard({
  data,
  place,
  avalanche,
  avgRows,
  mansfieldPack,
}: {
  data: PlaceSnowData;
  place: { isBase: boolean; id: string };
  avalanche: PlaceAvalancheData | null;
  avgRows: AvgRows | null | undefined;
  mansfieldPack: Mansfield | null | undefined;
}) {
  const groups = groupSnowGround(data.onTheGround);
  const headerStation = bestSnowGroundForHeader([...groups.measured, ...groups.manual, ...groups.quiet]);
  const depthField = headerStation?.fields.find((f) => /depth/i.test(f.label));
  const recentField = headerStation?.fields.find((f) => /snow|new/i.test(f.label) && !/depth/i.test(f.label));
  const headerAge = formatSnowAgeAgo(headerStation?.ageMinutes ?? null);
  const avy = avalancheSnowHeaderBadge(avalanche);
  const hasMansfield = place.id === 'mount-mansfield' && mansfieldPack;
  const showAvalanche = placeHasAvalancheForecastTab(avalanche) && avalanche;

  const measured = (
    <>
      <MeasuredRows data={data} />
      <StormReportsCompact data={data} />
    </>
  );
  const snowpack: ReactNode = hasMansfield ? <MansfieldPackSection pack={mansfieldPack} part="snow" /> : null;

  return (
    <section id="snow" className="panel scroll-mt-20">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-hairline px-2.5 py-2 sm:px-3 sm:py-2.5">
        <h2 className="font-heading text-tag font-bold uppercase tracking-wide text-ink-2">Snow &amp; avalanche</h2>
        {avy ? <SnowAvalancheHeaderLine avy={avy} /> : null}
        {depthField ? (
          <span className="text-sm">
            Depth <span className="font-bold">{depthField.value}</span>
            {headerStation ? (
              <span className="text-ink-2">
                {' '}
                · {headerStation.name}
              </span>
            ) : null}
          </span>
        ) : null}
        {recentField ? (
          <span className="text-sm">
            Recent <span className="font-bold">{recentField.value}</span>
          </span>
        ) : null}
        {headerAge ? <span className="text-caption text-ink-2">{headerAge}</span> : null}
      </div>
      <div className="space-y-0">
        {measured}
        {showAvalanche ? <SnowAvalanchePlacePanel data={avalanche} /> : null}
        {avgRows ? (
          <div className="border-t border-hairline px-2.5 py-2 sm:px-3">
            <AvgForecastSection results={avgRows} sectionId="avalanche-weather-guidance" />
          </div>
        ) : null}
        {snowpack ? <div className="border-t border-hairline">{snowpack}</div> : null}
      </div>
      <SnowLinksChips data={data} />
    </section>
  );
}