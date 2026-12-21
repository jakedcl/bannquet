import Link from 'next/link';
import type { ReactNode } from 'react';
import { Tag } from '@/components/hub/Button';
import { Notice } from '@/components/hub/Notice';
import { ReadingGrid, ReadingTile } from '@/components/mountain-weather/kit';
import { SnowAvalancheBlock } from '@/components/mountain-weather/SnowAvalancheBlock';
import { AvgForecastSection } from '@/components/mountain-weather/AvgForecastSection';
import { SnowDashboardViews } from '@/components/mountain-weather/smart-card/SnowDashboardViews';
import { MansfieldPackSection } from '@/components/mountain-weather/MansfieldPackSection';
import { ObservationAgeText } from '@/components/mountain-weather/ObservationAgeLine';
import type { PlaceAvalancheData } from '@/lib/mountain-weather/read-place-avalanche';
import type { PlaceSnowData, SnowGroundReading } from '@/lib/mountain-weather/snow-types';
import { groupSnowGround, snowPlacementLine } from '@/lib/mountain-weather/snow-place-ground';
import { avalancheMaxDangerLevel } from '@/lib/mountain-weather/avalanche-display';

const DANGER_NAMES = ['', 'Low', 'Moderate', 'Considerable', 'High', 'Extreme'] as const;
import type { readAvgForPlace } from '@/lib/mountain-weather/read-place-avg';
import type { readMansfieldPack } from '@/lib/mountain-weather/read-mansfield-pack';
import { NOHRSC_STATION_SNOWDEPTH_DEF } from '@/lib/mountain-weather/readers/nohrsc-station-snowdepth';
import { LOCAL_SNOW_RADIUS_MI } from '@/lib/mountain-weather/local-snow-reports';
import { formatEt } from '@/lib/mountain-weather/format-display';
import { iemLsrSnowSourceDef } from '@/lib/mountain-weather/readers/iem-lsr-snow';
import { nwsPnsSourceDef } from '@/lib/mountain-weather/readers/nws-pns-latest';
import { SourceReceipt } from '@/components/mountain-weather/kit';
import { CollapsibleSection } from '@/components/mountain-weather/CollapsibleSection';

const COCORAHS_MAPS_URL = 'https://maps.cocorahs.org/';
import { NOHRSC_NE_INDEX_DEF } from '@/lib/mountain-weather/readers/nohrsc-northeast-images';
import { NERFC_SNOW_OPS_DEF } from '@/lib/mountain-weather/readers/nerfc-snow-ops';
import { WPC_SNOW_PAGE_URL } from '@/lib/mountain-weather/readers/wpc-pwpf-snow';

type AvgRows = Awaited<ReturnType<typeof readAvgForPlace>>;
type Mansfield = Awaited<ReturnType<typeof readMansfieldPack>>;

function topSnowNumbers(rows: SnowGroundReading[]): { depth?: string; recent?: string; age?: string } {
  const active = rows.find((r) => !r.stale && r.fields.length);
  if (!active) return {};
  const depth = active.fields.find((f) => /depth/i.test(f.label));
  const recent = active.fields.find((f) => /snow|new/i.test(f.label) && !/depth/i.test(f.label));
  const age = active.ageMinutes != null ? `${active.ageMinutes}m` : active.observedAtEt ?? undefined;
  return {
    depth: depth?.value,
    recent: recent?.value,
    age,
  };
}

function avalancheTopStrip(avalanche: PlaceAvalancheData | null): { label: string; href: string | null } | null {
  if (!avalanche) return null;
  const rated = avalanche.centers.find((c) => c.data && c.data.dangerLevel != null && c.data.dangerLevel > 0);
  const center = rated ?? avalanche.centers.find((c) => c.data);
  const bundle = center?.data;
  if (!bundle) return null;
  const max = avalancheMaxDangerLevel(bundle);
  const label =
    max > 0 && max < DANGER_NAMES.length
      ? `${DANGER_NAMES[max]} danger`
      : bundle.bottomLine?.slice(0, 48) ?? 'Avalanche';
  return { label, href: center?.sourceUrl ?? null };
}

function MeasuredRows({ data, place }: { data: PlaceSnowData; place: { isBase: boolean } }) {
  const groups = groupSnowGround(data.onTheGround);
  const rows = [...groups.measured, ...groups.manual];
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
  return (
    <ul className="divide-y divide-hairline">
      {rows.map((row) => (
        <li key={row.dedupeKey} className="py-3 first:pt-0">
          <p className="font-bold">{row.name}</p>
          <p className="text-caption text-ink-2">
            {snowPlacementLine(row, place)} · {row.kind === 'manual' ? 'Manual' : 'Measured'}
          </p>
          <div className={`mt-2 ${row.stale ? 'opacity-60' : ''}`}>
            <ReadingGrid>
              {row.fields.map((f) => (
                <ReadingTile key={f.label} label={f.label} value={f.value} sub={f.sub} />
              ))}
            </ReadingGrid>
          </div>
          <p className="mt-1 text-caption text-ink-2">
            <ObservationAgeText reading={{ ageMinutes: row.ageMinutes, stale: row.stale, source: row.source, manual: row.kind === 'manual' }} />
          </p>
        </li>
      ))}
    </ul>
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
        <CollapsibleSection title={`Storm reports (${data.lsrSnow.length})`} subtitle={`Within ${LOCAL_SNOW_RADIUS_MI} mi`} defaultOpen={false}>
          <ul className="divide-y divide-hairline text-sm">
            {data.lsrSnow.slice(0, 15).map((e) => (
              <li key={e.id} className="py-2">
                <span className="font-bold">
                  {e.magnitude ?? '—'} {e.unit ?? ''}
                </span>{' '}
                · {e.city ?? '—'}
                <span className="block text-caption text-ink-2">
                  {e.distanceMi?.toFixed(1) ?? '—'} mi · {formatEt(e.valid)} ET
                </span>
              </li>
            ))}
          </ul>
          <SourceReceipt org={lsrDef.org} product="Local Storm Reports" href={lsrDef.url} />
        </CollapsibleSection>
      ) : null}
      {data.pns ? (
        <CollapsibleSection title="Office snowfall bulletin" defaultOpen={false}>
          <ul className="divide-y divide-hairline text-sm">
            {data.pns.parsedLines.slice(0, 20).map((line, i) => (
              <li key={i} className="py-1.5">
                <span className="font-bold">{line.amount}</span> · {line.location}
              </li>
            ))}
          </ul>
          <SourceReceipt org={pnsDef.org} product="PNS" at={data.pns.issuanceTime} href={pnsDef.url} />
        </CollapsibleSection>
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
  adirondackPlace,
}: {
  data: PlaceSnowData;
  place: { isBase: boolean; id: string };
  avalanche: PlaceAvalancheData | null;
  avgRows: AvgRows | null | undefined;
  mansfieldPack: Mansfield | null | undefined;
  adirondackPlace: boolean;
}) {
  const groups = groupSnowGround(data.onTheGround);
  const nums = topSnowNumbers([...groups.measured, ...groups.manual]);
  const avy = avalancheTopStrip(avalanche);
  const hasMansfield = place.id === 'mount-mansfield' && mansfieldPack;
  const views = [{ id: 'measured', label: 'Measured' }];
  if (avalanche !== undefined) views.push({ id: 'avalanche', label: 'Avalanche' });
  if (hasMansfield) views.push({ id: 'snowpack', label: 'Snowpack' });

  const measured = (
    <>
      <MeasuredRows data={data} place={place} />
      <StormReportsCompact data={data} />
    </>
  );
  const avalancheView = (
    <>
      <SnowAvalancheBlock data={avalanche} adirondackPlace={adirondackPlace} />
      {avgRows ? <AvgForecastSection results={avgRows} sectionId="avalanche-weather-guidance" /> : null}
    </>
  );
  const snowpack: ReactNode = hasMansfield ? <MansfieldPackSection pack={mansfieldPack} part="snow" /> : null;

  return (
    <section id="snow" className="panel scroll-mt-20">
      <div className="flex flex-wrap items-center gap-3 border-b border-hairline p-3 sm:p-4">
        <h2 className="font-heading text-meta font-bold uppercase tracking-wide">Snow</h2>
        {avy ? (
          avy.href ? (
            <Link href={avy.href} className="chip chip-on no-underline" target="_blank" rel="noopener noreferrer">
              {avy.label}
            </Link>
          ) : (
            <Tag kind="arrow">{avy.label}</Tag>
          )
        ) : null}
        {nums.depth ? (
          <span className="text-sm">
            Depth <span className="font-bold">{nums.depth}</span>
          </span>
        ) : null}
        {nums.recent ? (
          <span className="text-sm">
            Recent <span className="font-bold">{nums.recent}</span>
          </span>
        ) : null}
        {nums.age ? <span className="text-caption text-ink-2">{nums.age}</span> : null}
      </div>
      <SnowDashboardViews views={views} measured={measured} avalanche={avalancheView} snowpack={snowpack} />
      <SnowLinksChips data={data} />
    </section>
  );
}