import type { ReactNode } from 'react';
import { mansfieldSnowpackContent } from '@/components/mountain-weather/MansfieldPackSection';
import { DANGER_COLORS } from '@/components/mountain-weather/kit';
import type { PlaceAvalancheData } from '@/lib/mountain-weather/read-place-avalanche';
import type { PlaceSnowData, SnowGroundReading } from '@/lib/mountain-weather/snow-types';
import {
  bestSnowGroundForHeader,
  formatSnowAgeAgo,
  groupSnowGround,
} from '@/lib/mountain-weather/snow-place-ground';
import {
  avalancheBulletinIsLive,
  avalancheSnowHeaderBadge,
  avalancheSnowProseSplit,
  avalancheSnowTeaserLine,
  placeHasAvalancheForecastTab,
} from '@/lib/mountain-weather/avalanche-display';
import { AvgForecastGuidanceFlat } from '@/components/mountain-weather/AvgForecastGuidanceFlat';
import type { readAvgForPlace } from '@/lib/mountain-weather/read-place-avg';
import type { readMansfieldPack } from '@/lib/mountain-weather/read-mansfield-pack';
import { LOCAL_SNOW_RADIUS_MI } from '@/lib/mountain-weather/local-snow-reports';
import { formatEt } from '@/lib/mountain-weather/format-display';
import { iemLsrSnowSourceDef } from '@/lib/mountain-weather/readers/iem-lsr-snow';
import { nwsPnsSourceDef } from '@/lib/mountain-weather/readers/nws-pns-latest';
import { SourceHeaderCredit } from '@/components/mountain-weather/kit';
import { CardBriefing, type CardBriefingTab } from '@/components/mountain-weather/smart-card/CardBriefing';
import { stationDisplayName } from '@/lib/mountain-weather/station-card';
import { reportAmount, reportPlace, writtenBeforeToday } from '@/lib/mountain-weather/snow-card';
import { AdirondackAvalancheCommunityNote } from '@/components/mountain-weather/AdirondackAvalancheCommunityNote';
import { PlaceSnowGroundStationList } from '@/components/mountain-weather/PlaceSnowGroundStationList';
import { placeIsInAdirondacks } from '@/lib/mountain-weather/adirondack-place';
import { SnowAvalanchePlacePanel } from '@/components/mountain-weather/SnowAvalanchePlacePanel';
type AvgRows = Awaited<ReturnType<typeof readAvgForPlace>>;
type Mansfield = Awaited<ReturnType<typeof readMansfieldPack>>;
type LsrSnowEvent = PlaceSnowData['lsrSnow'][number];

/** Default storm-report list length on place Snow tabs. */
const STORM_REPORT_CAP = 5;

function StormReportRow({ e }: { e: LsrSnowEvent }) {
  return (
    <li className="flex flex-wrap items-baseline gap-x-2 py-1">
      <span className="w-14 shrink-0 font-bold">{reportAmount(e.magnitude, e.unit)}</span>
      <span>{reportPlace(e.city)}</span>
      <span className="text-ink-3">
        {e.distanceMi !== undefined ? `${e.distanceMi.toFixed(1)} mi away · ` : ''}
        {formatEt(e.valid)}
      </span>
    </li>
  );
}

function StormReportsList({ reports }: { reports: PlaceSnowData['lsrSnow'] }) {
  const newest = [...reports].sort((a, b) => Date.parse(b.valid) - Date.parse(a.valid));
  const rest = newest.slice(STORM_REPORT_CAP);
  return (
    <>
      <ul>
        {newest.slice(0, STORM_REPORT_CAP).map((e) => (
          <StormReportRow key={e.id} e={e} />
        ))}
      </ul>
      {rest.length > 0 ? (
        <details>
          <summary className="cursor-pointer py-1 font-bold text-ink-2">{rest.length} more</summary>
          <ul>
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

function SnowAvalancheHeaderLine({ avy, expired }: { avy: NonNullable<ReturnType<typeof avalancheSnowHeaderBadge>>; expired: boolean }) {
  const inner =
    avy.dangerLevel != null && avy.dangerLevel >= 1 && avy.dangerLevel <= 5 ? (
      <span className="inline-flex items-center gap-1.5 text-sm font-bold">
        <span
          className="h-2 w-2 shrink-0 rounded-full border border-ink/20"
          style={{ backgroundColor: DANGER_COLORS[avy.dangerLevel] }}
          aria-hidden
        />
        <span className={avy.dangerLevel >= 4 ? 'text-danger' : 'text-ink'}>
          {avy.label} avalanche danger{expired ? ' (expired forecast)' : ''}
        </span>
      </span>
    ) : (
      <span className="text-caption text-ink-2">No avalanche danger rating</span>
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

/** The detail behind the card, one tab each; a tab is left out when its source has nothing. */
function snowTabs({
  data,
  avalanche,
  avgRows,
  snowpack,
  adirondacks,
}: {
  data: PlaceSnowData;
  avalanche: PlaceAvalancheData | null;
  avgRows: AvgRows | null | undefined;
  snowpack: ReactNode;
  adirondacks: boolean;
}): CardBriefingTab[] {
  const lsrDef = iemLsrSnowSourceDef(data.office);
  const pnsDef = nwsPnsSourceDef(data.office);
  const tabs: CardBriefingTab[] = [];
  if (avalanche || adirondacks) {
    tabs.push({
      id: 'avalanche',
      label: 'Avalanche',
      body: (
        <>
          {avalanche ? <SnowAvalanchePlacePanel data={avalanche} /> : null}
          {adirondacks ? <AdirondackAvalancheCommunityNote /> : null}
        </>
      ),
    });
  }
  if (data.lsrSnow.length > 0) {
    tabs.push({
      id: 'snow-reports',
      label: `Snow reports (${data.lsrSnow.length})`,
      body: <StormReportsList reports={data.lsrSnow} />,
      credit: <SourceHeaderCredit org={`Within ${LOCAL_SNOW_RADIUS_MI} mi, last 14 days · ${lsrDef.org}`} href={lsrDef.url} />,
    });
  }
  if (data.pns) {
    tabs.push({
      id: 'snowfall-bulletin',
      label: 'Snowfall totals',
      body: (
        <ul>
          {data.pns.parsedLines.slice(0, 20).map((line, i) => (
            <li key={i} className="py-0.5">
              <span className="font-bold">{line.amount}</span> · {line.location}
            </li>
          ))}
        </ul>
      ),
      credit: <SourceHeaderCredit org={pnsDef.org} at={data.pns.issuanceTime} href={pnsDef.url} />,
    });
  }
  if (avgRows?.length) {
    tabs.push({
      id: 'avalanche-weather-guidance',
      label: 'Mountain weather table',
      wide: true,
      body: <AvgForecastGuidanceFlat results={avgRows} bare />,
    });
  }
  if (snowpack) tabs.push({ id: 'snowpack', label: 'Usual depth', body: snowpack });
  return tabs;
}

/** The closed line: the avalanche center's main point, dated when it is not from today, else the newest report. */
function snowTeaser(avalanche: PlaceAvalancheData | null, reports: LsrSnowEvent[]): string {
  const point = avalancheSnowTeaserLine(avalanche);
  if (point) {
    const from = avalanche?.centers.find((c) => c.status !== 'error' && c.data && avalancheSnowProseSplit(c.data).teaser);
    const day = writtenBeforeToday(from?.data?.publishedTime ?? from?.issuedAt);
    return day ? `From ${day}: ${point}` : point;
  }
  const newest = [...reports].sort((a, b) => Date.parse(b.valid) - Date.parse(a.valid))[0];
  if (newest) return `${reportAmount(newest.magnitude, newest.unit)} reported ${reportPlace(newest.city)}, ${formatEt(newest.valid)}`;
  return 'Avalanche and snow details';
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
  const avyExpired = Boolean(avalanche) && !avalanche!.centers.some((c) => avalancheBulletinIsLive(c.status, c.data));
  const hasMansfield = place.id === 'mount-mansfield' && mansfieldPack;
  const showAvalanche = placeHasAvalancheForecastTab(avalanche) && avalanche;
  const adirondacks = sectionId ? placeIsInAdirondacks(sectionId) : false;
  const snowpack = hasMansfield ? mansfieldSnowpackContent(mansfieldPack) : null;
  const tabs = snowTabs({ data, avalanche: showAvalanche || null, avgRows, snowpack, adirondacks });

  return (
    <section id="snow" className="panel scroll-mt-20">
      <div className="space-y-1 px-2.5 py-2 sm:px-3 sm:py-2.5">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <h2 className="font-heading text-tag font-bold uppercase tracking-wide text-ink-2">Snow &amp; avalanche</h2>
          {avy ? <SnowAvalancheHeaderLine avy={avy} expired={avyExpired} /> : null}
        </div>
        {depthField && headerStation ? (
          <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
            <span className="text-2xl font-bold leading-none tabular-nums">{depthField.value}</span>
            <span>on the ground</span>
            {recentField ? (
              <span>
                Recent <b>{recentField.value}</b>
              </span>
            ) : null}
            <span className="text-caption text-ink-3">
              {stationDisplayName(headerStation.name)} · {snowStationWhere(headerStation)}
              {headerAge ? ` · ${headerAge}` : ''}
            </span>
          </p>
        ) : null}
        {tabs.length > 0 ? (
          <CardBriefing id="snow-details" title="Snow details" teaser={snowTeaser(showAvalanche || null, data.lsrSnow)} tabs={tabs} />
        ) : null}
      </div>
      {!hideStationList ? (
        <div className="border-t border-hairline px-2.5 py-2 sm:px-3">
          <PlaceSnowGroundStationList rows={data.onTheGround} nohrscTableUrl={data.nohrscTableUrl} />
        </div>
      ) : null}
    </section>
  );
}
