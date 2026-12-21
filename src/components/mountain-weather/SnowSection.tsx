import type { ReactNode } from 'react';
import { Card } from '@/components/hub/Card';
import { Notice } from '@/components/hub/Notice';
import { Tag } from '@/components/hub/Button';
import { ListGroup, ListRow } from '@/components/hub/ListRow';
import { SectionHeader } from '@/components/hub/SectionHeader';
import { CollapsibleSection } from '@/components/mountain-weather/CollapsibleSection';
import type { PlaceAvalancheData } from '@/lib/mountain-weather/read-place-avalanche';
import type { PlaceSnowData, SnowGroundReading } from '@/lib/mountain-weather/snow-types';
import { NOHRSC_NE_INDEX_DEF } from '@/lib/mountain-weather/readers/nohrsc-northeast-images';
import { NOHRSC_STATION_SNOWDEPTH_DEF } from '@/lib/mountain-weather/readers/nohrsc-station-snowdepth';
import { NERFC_SNOW_OPS_DEF } from '@/lib/mountain-weather/readers/nerfc-snow-ops';
import { WPC_PWPF_SNOW_DEF, WPC_SNOW_PAGE_URL } from '@/lib/mountain-weather/readers/wpc-pwpf-snow';
import { nwsPnsSourceDef } from '@/lib/mountain-weather/readers/nws-pns-latest';
import { iemLsrSnowSourceDef } from '@/lib/mountain-weather/readers/iem-lsr-snow';
import { LOCAL_SNOW_RADIUS_MI } from '@/lib/mountain-weather/local-snow-reports';
import { groupSnowGround, quietReason, snowPlacementLine } from '@/lib/mountain-weather/snow-place-ground';
import { ObservationAgeText } from '@/components/mountain-weather/ObservationAgeLine';
import { formatEt } from '@/lib/mountain-weather/format-display';
import { SnowRemoteImage } from '@/components/mountain-weather/SnowRemoteImage';
import { ImageCaption, ReadingGrid, ReadingTile, SourceReceipt, shortOrg } from '@/components/mountain-weather/kit';
import { SnowAvalancheBlock } from '@/components/mountain-weather/SnowAvalancheBlock';
import { OfficialMapsPanel } from '@/components/mountain-weather/OfficialMapsPanel';

type PlaceInfo = { isBase: boolean };

const COCORAHS_MAPS_URL = 'https://maps.cocorahs.org/';

function SnowImageGrid({
  title,
  defaultOpen = false,
  product,
  org,
  sourceUrl,
  modeled,
  images,
}: {
  title: string;
  defaultOpen?: boolean;
  product: string;
  org: string;
  sourceUrl: string;
  modeled?: boolean;
  images: PlaceSnowData['wpcImages'];
}) {
  if (!images.length) return null;
  return (
    <CollapsibleSection
      title={title}
      subtitle={`${product} · ${shortOrg(org)}${modeled ? ' · modeled' : ' · forecast'}`}
      defaultOpen={defaultOpen}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {images.map((img) => (
          <figure key={img.id} className="space-y-1">
            <figcaption className="text-xs font-bold">{img.label}</figcaption>
            <SnowRemoteImage key={img.url} src={img.url} alt={img.label} sourceUrl={sourceUrl} />
            <ImageCaption label={img.validTimeLabel} href={img.url} prefix={modeled ? 'Model run' : 'Valid'} />
          </figure>
        ))}
      </div>
      <SourceReceipt org={org} product={product} href={sourceUrl} linkLabel="Source page" />
    </CollapsibleSection>
  );
}

/* ---- On the ground ------------------------------------------------------ */

function StationName({ row }: { row: SnowGroundReading }) {
  return (
    <p className="flex flex-wrap items-center gap-2">
      {row.href ? (
        <a href={row.href} className="font-bold underline">
          {row.name}
        </a>
      ) : (
        <span className="font-bold">{row.name}</span>
      )}
      <Tag kind="outline">{row.kind === 'manual' ? 'Manual' : 'Measured'}</Tag>
    </p>
  );
}

function OperatorLine({ row }: { row: SnowGroundReading }) {
  return (
    <>
      {row.operator}
      {row.relay ? ` · via ${row.relay}` : ''}
    </>
  );
}

/** One station or observer: who and where, its numbers, and how old they are. */
function GroundRow({ row, place }: { row: SnowGroundReading; place: PlaceInfo }) {
  return (
    <li className="py-3 first:pt-0 last:pb-0">
      <StationName row={row} />
      <p className="mt-0.5 text-caption text-ink-2">
        <OperatorLine row={row} />
      </p>
      <p className="text-caption text-ink-2">{snowPlacementLine(row, place)}</p>
      <div className={`mt-2 ${row.stale ? 'opacity-60' : ''}`}>
        <ReadingGrid>
          {row.fields.map((f) => (
            <ReadingTile key={f.label} label={f.label} value={f.value} sub={f.sub} />
          ))}
        </ReadingGrid>
      </div>
      <p className="mt-2 text-caption text-ink-2">
        <ObservationAgeText
          reading={{ ageMinutes: row.ageMinutes, stale: row.stale, source: row.source, manual: row.kind === 'manual' }}
        />
        {row.observedAtEt ? ` · ${row.observedAtEt} ET` : null}
        {row.sourceHref ? (
          <>
            {' · '}
            <a href={row.sourceHref} className="font-bold underline" target="_blank" rel="noopener noreferrer">
              Source ›
            </a>
          </>
        ) : null}
      </p>
    </li>
  );
}

function QuietList({ rows, place }: { rows: SnowGroundReading[]; place: PlaceInfo }) {
  if (!rows.length) return null;
  return (
    <CollapsibleSection
      title={`No recent snow report (${rows.length})`}
      subtitle="Linked stations and observers with nothing new to show"
      defaultOpen={false}
    >
      <ul className="divide-y divide-hairline text-sm">
        {rows.map((row) => (
          <li key={row.dedupeKey} className="py-2 first:pt-0 last:pb-0">
            <StationName row={row} />
            <p className="text-caption text-ink-2">
              <OperatorLine row={row} /> · {snowPlacementLine(row, place)}
            </p>
            <p className="mt-0.5">{quietReason(row)}</p>
          </li>
        ))}
      </ul>
    </CollapsibleSection>
  );
}

function OnTheGround({ data, place }: { data: PlaceSnowData; place: PlaceInfo }) {
  const groups = groupSnowGround(data.onTheGround);
  const nohrscDown = data.nohrscTableOk === false || (data.unavailable ?? []).includes('NOHRSC');
  const otherDown = (data.unavailable ?? []).filter((name) => name !== 'NOHRSC');
  const tableUrl = data.nohrscTableUrl ?? NOHRSC_STATION_SNOWDEPTH_DEF.url;
  return (
    <>
      <SectionHeader
        title="On the ground"
        subtitle="What stations and observers near here reported. Each one is named, with how far away and how much higher or lower it is."
      />
      {nohrscDown ? (
        <Notice tone="warn">
          The NOHRSC station snow table is not answering right now, so its stations and CoCoRaHS volunteers are missing
          below.{' '}
          <a href={tableUrl} className="font-bold underline" target="_blank" rel="noopener noreferrer">
            NOHRSC table ›
          </a>
        </Notice>
      ) : null}
      {otherDown.length > 0 ? <Notice tone="warn">Not answering right now: {otherDown.join(', ')}.</Notice> : null}
      {groups.measured.length > 0 ? (
        <Card title="Snow sensors">
          <p className="text-caption text-ink-2">Instruments that measure snow depth on their own.</p>
          <ul className="mt-3 divide-y divide-hairline">
            {groups.measured.map((row) => (
              <GroundRow key={row.dedupeKey} row={row} place={place} />
            ))}
          </ul>
        </Card>
      ) : null}
      {groups.manual.length > 0 ? (
        <Card title="Observers">
          <p className="text-caption text-ink-2">
            People who measure once a day with a ruler and gauge: NWS cooperative observers and CoCoRaHS volunteers. Each
            report covers the observer&apos;s own day.
          </p>
          <ul className="mt-3 divide-y divide-hairline">
            {groups.manual.map((row) => (
              <GroundRow key={row.dedupeKey} row={row} place={place} />
            ))}
          </ul>
        </Card>
      ) : null}
      {groups.measured.length === 0 && groups.manual.length === 0 ? (
        <Notice>
          No station or observer near here has a recent snow report.{' '}
          <a href={tableUrl} className="font-bold underline" target="_blank" rel="noopener noreferrer">
            NOHRSC station table ›
          </a>
        </Notice>
      ) : null}
      <QuietList rows={groups.quiet} place={place} />
    </>
  );
}

/** Spotter and public reports the NWS office collected: manual, by town, not by station. */
function StormReports({ data }: { data: PlaceSnowData }) {
  const lsrDef = iemLsrSnowSourceDef(data.office);
  const pnsDef = nwsPnsSourceDef(data.office);
  return (
    <>
      <CollapsibleSection
        title={`Storm reports (${data.lsrSnow.length})`}
        subtitle={`Manual · Local Storm Reports · ${shortOrg(lsrDef.org)} · within ${LOCAL_SNOW_RADIUS_MI} mi, past 14 days`}
        defaultOpen={false}
      >
        <p className="text-caption text-ink-2">
          Snowfall that spotters and the public reported to the NWS, listed by town. Nearest first.
        </p>
        {data.lsrSnow.length ? (
          <ul className="mt-2 divide-y divide-hairline text-sm">
            {data.lsrSnow.slice(0, 25).map((e) => (
              <li key={e.id} className="py-2 first:pt-0 last:pb-0">
                <p>
                  <span className="font-bold">
                    {e.magnitude ?? '—'} {e.unit ?? ''}
                  </span>{' '}
                  · {e.city ?? '—'}
                  {e.state ? `, ${e.state}` : ''}
                </p>
                <p className="text-caption text-ink-2">
                  {e.distanceMi?.toFixed(1) ?? '—'} mi away · {formatEt(e.valid)} ET
                  {e.source ? ` · ${e.source}` : ''}
                  {e.remark && !/^[\s&$]*$/.test(e.remark) ? ` · ${e.remark}` : ''}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm">No snowfall reports within {LOCAL_SNOW_RADIUS_MI} mi in the past 14 days.</p>
        )}
        <SourceReceipt org={lsrDef.org} product="Local Storm Reports (LSR), relayed from the NWS" href={lsrDef.url} />
      </CollapsibleSection>
      {data.pns ? (
        <CollapsibleSection
          title="Office snowfall bulletin"
          subtitle={`Manual · Public Information Statement · ${shortOrg(pnsDef.org)}`}
          defaultOpen={false}
        >
          <p className="text-caption text-ink-2">Storm totals the NWS office collected from observers and spotters.</p>
          <ul className="mt-2 divide-y divide-hairline text-sm">
            {data.pns.parsedLines.slice(0, 30).map((line, i) => (
              <li key={i} className="py-1.5 first:pt-0 last:pb-0">
                <span className="font-bold">{line.amount}</span> · {line.location}
                <span className="text-caption text-ink-2">
                  {' '}
                  · {line.timeLabel}
                  {line.provider ? ` · ${line.provider}` : ''}
                </span>
              </li>
            ))}
          </ul>
          <SourceReceipt org={pnsDef.org} product="Public Information Statement (PNS)" at={data.pns.issuanceTime} href={pnsDef.url} />
        </CollapsibleSection>
      ) : null}
    </>
  );
}

/* ---- Forecasts ------------------------------------------------------------ */

function Forecasts({
  data,
  avalanche,
  adirondackPlace,
}: {
  data: PlaceSnowData;
  avalanche?: PlaceAvalancheData | null;
  adirondackPlace: boolean;
}) {
  return (
    <>
      <SectionHeader title="Forecasts" subtitle="From the National Weather Service. Forecasts, not measurements." />
      <SnowImageGrid
        title="Chance of snow"
        product="Probabilistic Snowfall (PWPF)"
        org={WPC_PWPF_SNOW_DEF.org}
        sourceUrl={WPC_SNOW_PAGE_URL}
        images={data.wpcImages}
      />
      {/* The office's storm-total graphic is one of these maps (Event total snow), so it is not shown twice. */}
      <CollapsibleSection
        title="Snow forecast maps"
        subtitle="From each NWS office · extra maps inside say when they are modeled"
        defaultOpen={false}
      >
        {/* relative: the panel's absolutely placed screen-reader labels otherwise escape the closed section and stretch the page. */}
        <div className="relative">
          <OfficialMapsPanel bundle={data.officialForecastMaps} snowSubset />
        </div>
      </CollapsibleSection>
      {avalanche !== undefined ? <SnowAvalancheBlock data={avalanche} adirondackPlace={adirondackPlace} /> : null}
    </>
  );
}

/* ---- Links ---------------------------------------------------------------- */

type LinkItem = { key: string; title: string; subtitle: string; href: string };

/** Links out, each labelled measured, manual, forecast or modeled. Rendered after the avalanche weather guidance. */
export function SnowLinksSection({ data }: { data: PlaceSnowData }) {
  const items: LinkItem[] = [
    ...data.stakes.map((stake) => ({
      key: stake.id,
      title: stake.title,
      subtitle: `${stake.kind === 'camera' ? 'Camera' : 'Manual'} · ${stake.operator}`,
      href: stake.href,
    })),
    { key: 'winter', title: `Winter weather page (${data.office})`, subtitle: 'Forecast · National Weather Service', href: data.winterPageUrl },
    { key: 'wssi', title: 'Winter storm impact map', subtitle: 'Forecast · NWS Weather Prediction Center', href: data.wssiUrl },
    { key: 'nohrsc-table', title: 'Snow depth table', subtitle: 'Measured and manual · NOHRSC', href: data.nohrscTableUrl ?? NOHRSC_STATION_SNOWDEPTH_DEF.url },
    { key: 'cocorahs', title: 'CoCoRaHS maps', subtitle: 'Manual · CoCoRaHS volunteers', href: COCORAHS_MAPS_URL },
    { key: 'nohrsc-model', title: 'Snow on the ground maps', subtitle: 'Modeled, not a measurement · NOHRSC', href: NOHRSC_NE_INDEX_DEF.url },
    { key: 'nerfc', title: 'Northeast River Forecast Center snow', subtitle: 'Modeled, not a measurement · NWS NERFC', href: NERFC_SNOW_OPS_DEF.url },
  ];
  return (
    <>
      <SectionHeader title="Links" subtitle="Other sites. Each says what kind of data it has." />
      <Card padded={false}>
        <ListGroup bare>
          {items.map((item) => (
            <ListRow key={item.key} href={item.href} external title={item.title} subtitle={item.subtitle} />
          ))}
        </ListGroup>
      </Card>
    </>
  );
}

/* ---- The tab --------------------------------------------------------------- */

/** The regional snow hub (/weather/snow): maps only. */
function SnowHubMaps({ data }: { data: PlaceSnowData }) {
  return (
    <>
      <SectionHeader
        title="Snow maps"
        subtitle="Regional forecast and modeled snow products (after avalanche overview above)"
      />
      <p className="text-sm text-ink-2">
        Place pages list measured snow, stakes and avalanche notes for that mountain.{' '}
        <a href={WPC_SNOW_PAGE_URL} className="font-bold underline" target="_blank" rel="noopener noreferrer">
          WPC snow forecast ›
        </a>
      </p>
      <OfficialMapsPanel bundle={data.officialForecastMaps} snowSubset />
      <SnowImageGrid
        title="Chance of snow"
        product="Probabilistic Snowfall (PWPF)"
        org={WPC_PWPF_SNOW_DEF.org}
        sourceUrl={WPC_SNOW_PAGE_URL}
        images={data.wpcImages}
      />
      {!data.wpcImages.length ? (
        <p className="text-sm text-ink-2">WPC graphics unavailable — use the WPC snow forecast link.</p>
      ) : null}
      <SnowImageGrid
        title="Snow cover maps (modeled)"
        product="NOHRSC snow model"
        org={NOHRSC_NE_INDEX_DEF.org}
        sourceUrl={NOHRSC_NE_INDEX_DEF.url}
        images={data.nohrscImages}
        modeled
      />
      <SnowImageGrid
        title="Snow cover maps (river forecast center)"
        product="NERFC snow composites"
        org={NERFC_SNOW_OPS_DEF.org}
        sourceUrl={NERFC_SNOW_OPS_DEF.url}
        images={data.nerfcImages}
        modeled
      />
    </>
  );
}

/**
 * A place's Snow tab, top to bottom: on the ground (snow sensors, then observers, then quiet stations), the Mansfield
 * stake where it applies, storm reports (manual), then NWS forecasts and avalanche. The page adds the avalanche
 * weather guidance and then {@link SnowLinksSection}.
 */
export function SnowSection({
  data,
  place = { isBase: false },
  isHub = false,
  avalanche,
  adirondackPlace = false,
  mansfield,
}: {
  data: PlaceSnowData;
  place?: PlaceInfo;
  isHub?: boolean;
  avalanche?: PlaceAvalancheData | null;
  adirondackPlace?: boolean;
  /** Mansfield HYD stake + climatology (snow part only), shown after the observers. */
  mansfield?: ReactNode;
}) {
  if (isHub) return <SnowHubMaps data={data} />;
  return (
    <>
      <p className="text-meta text-ink-2">
        Snow measured near this {place.isBase ? 'place' : 'summit'} comes first, with how old each report is. Forecasts
        come after it, then links.
      </p>
      <OnTheGround data={data} place={place} />
      {mansfield}
      <StormReports data={data} />
      <Forecasts data={data} avalanche={avalanche} adirondackPlace={adirondackPlace} />
    </>
  );
}
