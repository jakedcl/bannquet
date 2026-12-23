import type { ReactNode } from 'react';
import { MansfieldPackSection } from '@/components/mountain-weather/MansfieldPackSection';
import { DANGER_COLORS } from '@/components/mountain-weather/kit';
import type { PlaceAvalancheData } from '@/lib/mountain-weather/read-place-avalanche';
import type { PlaceSnowData, SnowGroundReading } from '@/lib/mountain-weather/snow-types';
import {
  bestSnowGroundForHeader,
  formatSnowAgeAgo,
  groupSnowGround,
} from '@/lib/mountain-weather/snow-place-ground';
import {
  avalancheSnowHeaderBadge,
  avalancheSnowTeaserLine,
  placeHasAvalancheForecastTab,
} from '@/lib/mountain-weather/avalanche-display';
import { AvgForecastGuidanceFlat } from '@/components/mountain-weather/AvgForecastGuidanceFlat';
import type { readAvgForPlace } from '@/lib/mountain-weather/read-place-avg';
import type { readMansfieldPack } from '@/lib/mountain-weather/read-mansfield-pack';
import { NOHRSC_STATION_SNOWDEPTH_DEF } from '@/lib/mountain-weather/readers/nohrsc-station-snowdepth';
import { LOCAL_SNOW_RADIUS_MI } from '@/lib/mountain-weather/local-snow-reports';
import { formatEt } from '@/lib/mountain-weather/format-display';
import { iemLsrSnowSourceDef } from '@/lib/mountain-weather/readers/iem-lsr-snow';
import { nwsPnsSourceDef } from '@/lib/mountain-weather/readers/nws-pns-latest';
import { SourceReceipt } from '@/components/mountain-weather/kit';
import { FlatCollapsible } from '@/components/mountain-weather/FlatCollapsible';
import { AdirondackAvalancheCommunityNote } from '@/components/mountain-weather/AdirondackAvalancheCommunityNote';
import { PlaceSnowGroundStationList } from '@/components/mountain-weather/PlaceSnowGroundStationList';
import { placeIsInAdirondacks } from '@/lib/mountain-weather/adirondack-place';
import { SnowAvalanchePlacePanel } from '@/components/mountain-weather/SnowAvalanchePlacePanel';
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

/** Where the header depth was measured, e.g. `9.4 mi away, 2,018 ft`, so a valley gauge never reads as the peak's. */
function snowStationWhere(station: Pick<SnowGroundReading, 'distanceMi' | 'elevationFt'>): string {
  const mi = station.distanceMi < 0.1 ? 'here' : `${Number(station.distanceMi.toFixed(1))} mi away`;
  return station.elevationFt == null ? mi : `${mi}, ${Math.round(station.elevationFt).toLocaleString('en-US')} ft`;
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

const COCORAHS_MAPS_URL = 'https://maps.cocorahs.org/';

function SnowResourceLinks({ data }: { data: PlaceSnowData }) {
  const links = [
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
    <div className="px-2.5 py-2 sm:px-3">
      <p className="text-tag font-bold uppercase tracking-wide text-ink-3">Snow resources</p>
      <ul className="mt-1 flex flex-wrap gap-x-2.5 gap-y-0.5 text-tag text-ink-3">
        {links.map((link) => (
          <li key={link.key}>
            <a href={link.href} className="text-ink-2 underline underline-offset-2" target="_blank" rel="noopener noreferrer">
              {link.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

function StormReportsCompact({ data }: { data: PlaceSnowData }) {
  const lsrDef = iemLsrSnowSourceDef(data.office);
  const pnsDef = nwsPnsSourceDef(data.office);
  if (!data.lsrSnow.length && !data.pns) return null;
  return (
    <div className="space-y-0">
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
  sectionId,
  avalanche,
  avgRows,
  mansfieldPack,
  hideStationList = false,
}: {
  data: PlaceSnowData;
  place: { isBase: boolean; id: string };
  sectionId?: string;
  avalanche: PlaceAvalancheData | null;
  avgRows: AvgRows | null | undefined;
  mansfieldPack: Mansfield | null | undefined;
  /** Unified place page: snow depth gauges live under #live; keep storm reports and avalanche here. */
  hideStationList?: boolean;
}) {
  const groups = groupSnowGround(data.onTheGround);
  const headerStation = bestSnowGroundForHeader([...groups.measured, ...groups.manual, ...groups.quiet]);
  const depthField = headerStation?.fields.find((f) => /depth/i.test(f.label));
  const recentField = headerStation?.fields.find((f) => /snow|new/i.test(f.label) && !/depth/i.test(f.label));
  const headerAge = formatSnowAgeAgo(headerStation?.ageMinutes ?? null);
  const avy = avalancheSnowHeaderBadge(avalanche);
  const hasMansfield = place.id === 'mount-mansfield' && mansfieldPack;
  const showAvalanche = placeHasAvalancheForecastTab(avalanche) && avalanche;
  const avyTeaser = avalancheSnowTeaserLine(showAvalanche ? avalanche : null);
  const showAdirondackAvyNote = sectionId ? placeIsInAdirondacks(sectionId) : false;

  const snowpack: ReactNode = hasMansfield ? <MansfieldPackSection pack={mansfieldPack} part="snow" /> : null;

  return (
    <section id="snow" className="panel scroll-mt-20">
      <div className="flex flex-nowrap items-center gap-x-2 overflow-x-auto border-b border-hairline px-2.5 py-2 text-sm [-webkit-overflow-scrolling:touch] sm:gap-x-3 sm:px-3 sm:py-2.5">
        <h2 className="shrink-0 whitespace-nowrap font-heading text-tag font-bold uppercase tracking-wide text-ink-2">
          Snow &amp; avalanche
        </h2>
        {avy ? (
          <span className="shrink-0 whitespace-nowrap">
            <SnowAvalancheHeaderLine avy={avy} />
          </span>
        ) : null}
        {depthField ? (
          <span className="shrink-0 whitespace-nowrap">
            <span className="font-bold">{depthField.value}</span> on the ground
            {headerStation ? (
              <span className="text-ink-2">
                {' '}
                at {headerStation.name} ({snowStationWhere(headerStation)})
              </span>
            ) : null}
          </span>
        ) : null}
        {recentField ? (
          <span className="shrink-0 whitespace-nowrap">
            Recent <span className="font-bold">{recentField.value}</span>
          </span>
        ) : null}
        {headerAge ? <span className="shrink-0 whitespace-nowrap text-caption text-ink-2">{headerAge}</span> : null}
      </div>
      <div className="divide-y divide-hairline">
        {avyTeaser ? (
          <p className="px-2.5 py-2 text-caption leading-snug text-ink sm:px-3">{avyTeaser}</p>
        ) : null}
        {showAdirondackAvyNote ? <AdirondackAvalancheCommunityNote /> : null}
        {!hideStationList ? (
          <div className="px-2.5 py-2 sm:px-3">
            <PlaceSnowGroundStationList rows={data.onTheGround} nohrscTableUrl={data.nohrscTableUrl} />
          </div>
        ) : null}
        <div>
          <StormReportsCompact data={data} />
          {showAvalanche ? <SnowAvalanchePlacePanel data={avalanche} /> : null}
          {avgRows ? (
            <AvgForecastGuidanceFlat results={avgRows} anchorId="avalanche-weather-guidance" />
          ) : null}
        </div>
        {snowpack ? <div>{snowpack}</div> : null}
        <SnowResourceLinks data={data} />
      </div>
    </section>
  );
}