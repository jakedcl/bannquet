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
import { ObservationAgeText } from '@/components/mountain-weather/ObservationAgeLine';
import { formatEt } from '@/lib/mountain-weather/format-display';
import { SnowRemoteImage } from '@/components/mountain-weather/SnowRemoteImage';
import { ImageCaption, SourceReceipt, shortOrg } from '@/components/mountain-weather/kit';
import { SnowAvalancheBlock } from '@/components/mountain-weather/SnowAvalancheBlock';
import { OfficialMapsPanel } from '@/components/mountain-weather/OfficialMapsPanel';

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

function elevationGapText(row: SnowGroundReading): string | null {
  if (row.elevationDiffFt === null || Math.abs(row.elevationDiffFt) < 100) return null;
  return `${Math.abs(row.elevationDiffFt).toLocaleString('en-US')} ft ${row.elevationDiffFt < 0 ? 'lower' : 'higher'} than this place`;
}

function GroundRow({ row }: { row: SnowGroundReading }) {
  const distant = row.distanceMi > 25;
  return (
    <li className="border border-hairline bg-white/50 p-2 text-sm">
      <p className="font-bold">
        {row.name}
        <span className="ml-1 font-normal text-ink-2">
          · {row.kind === 'manual' ? 'Manual' : 'Measured'}
          {row.elevationFt != null ? ` · ${row.elevationFt.toLocaleString('en-US')} ft` : ''}
        </span>
      </p>
      <p className="text-xs text-ink">
        {row.distanceMi} mi away
        {elevationGapText(row) ? ` · ${elevationGapText(row)}` : ''}
        {' · '}
        {row.operator}
        {row.relay ? ` (via ${row.relay})` : ''}
      </p>
      {distant ? (
        <p className="text-xs font-bold text-amber-950">Distant station — conditions here may differ.</p>
      ) : null}
      <ul className="mt-1 space-y-0.5 text-sm">
        {row.fields.map((f) => (
          <li key={`${row.dedupeKey}-${f.label}`}>
            <span className="font-bold">{f.label}:</span> {f.value}
          </li>
        ))}
      </ul>
      <p className="text-xs text-ink-2">
        <ObservationAgeText
          reading={{
            ageMinutes: row.ageMinutes,
            stale: row.stale,
            source: row.source,
            manual: row.kind === 'manual',
          }}
        />
        {row.observedAtEt ? ` · ${row.observedAtEt} ET` : null}
        {row.href ? (
          <>
            {' · '}
            <a href={row.href} className="font-bold underline" target="_blank" rel="noopener noreferrer">
              Source ›
            </a>
          </>
        ) : null}
      </p>
    </li>
  );
}

function OnTheGroundBlock({ data }: { data: PlaceSnowData }) {
  const rows = data.onTheGround.filter((r) => r.fields.some((f) => f.value !== 'No report in table' && f.value !== 'No recent reading'));
  const silent = data.onTheGround.length - rows.length;
  return (
    <CollapsibleSection title="On the ground" subtitle="Named stations — depth, new snow, elevation and distance" defaultOpen>
      {rows.length === 0 ? (
        <p className="text-sm">
          No snow depth or snowfall reports from linked stations right now.{' '}
          <a
            href={data.nohrscTableUrl ?? NOHRSC_STATION_SNOWDEPTH_DEF.url}
            className="font-bold underline"
            target="_blank"
            rel="noopener noreferrer"
          >
            NOHRSC station table ›
          </a>
        </p>
      ) : (
        <p className="text-xs text-ink-2">
          Each line is one physical station or observer. Elevations are the instrument site, not the summit unless the
          name says so.
        </p>
      )}
      <ul className="space-y-3">
        {data.onTheGround.map((row) => (
          <GroundRow key={row.dedupeKey} row={row} />
        ))}
      </ul>
      {silent > 0 ? <p className="text-xs text-ink-2">{silent} bound station{silent === 1 ? '' : 's'} had no snow row in the latest table.</p> : null}
      <SourceReceipt
        org={NOHRSC_STATION_SNOWDEPTH_DEF.org}
        product="Station snow depth table (NOHRSC, CoCoRaHS) and linked mesonet / SCAN stations"
        at={data.nohrscTableIssuedAt}
        href={data.nohrscTableUrl ?? NOHRSC_STATION_SNOWDEPTH_DEF.url}
      />
    </CollapsibleSection>
  );
}

function StakesBlock({ data }: { data: PlaceSnowData }) {
  if (!data.stakes.length) return null;
  return (
    <CollapsibleSection title="Stakes and snow cameras" subtitle="Manual stakes and resort snow cameras (link out)" defaultOpen>
      <ul className="space-y-2 text-sm">
        {data.stakes.map((stake) => (
          <li key={stake.id} className="border border-hairline bg-white/50 p-2">
            <p className="font-bold">
              <a href={stake.href} className="underline" target="_blank" rel="noopener noreferrer">
                {stake.title}
              </a>
            </p>
            <p className="text-xs text-ink">
              {stake.operator} · {stake.kind === 'camera' ? 'Camera' : 'Manual stake'}
            </p>
            {stake.note ? <p className="text-xs text-ink-2">{stake.note}</p> : null}
          </li>
        ))}
      </ul>
    </CollapsibleSection>
  );
}

/**
 * Snow tab order: on the ground, stakes, avalanche, recent reports, then forecast maps (collapsed).
 */
export function SnowSection({
  data,
  placeName,
  isHub = false,
  avalanche,
  adirondackPlace = false,
  mansfield,
}: {
  data: PlaceSnowData;
  placeName?: string;
  isHub?: boolean;
  avalanche?: PlaceAvalancheData | null;
  adirondackPlace?: boolean;
  /** Mansfield HYD stake + climatology (snow part only); shown under Stakes. */
  mansfield?: React.ReactNode;
}) {
  const pnsDef = nwsPnsSourceDef(data.office);
  const lsrDef = iemLsrSnowSourceDef(data.office);

  return (
    <>
      <h2 className="text-lg font-bold uppercase tracking-wide text-ink">Snow</h2>
      <p className="text-sm text-ink-2">
        {isHub
          ? 'Regional snow maps and links. Place pages list measured snow, stakes and avalanche notes for that mountain.'
          : 'Measured and manual snow reports from linked stations, then stakes, avalanche notes and nearby storm reports. Maps below are forecast or modeled — not live on the ground.'}{' '}
        {!isHub ? (
          <a href={data.winterPageUrl} className="font-bold underline" target="_blank" rel="noopener noreferrer">
            NWS winter page ›
          </a>
        ) : (
          <a href={WPC_SNOW_PAGE_URL} className="font-bold underline" target="_blank" rel="noopener noreferrer">
            WPC snow forecast ›
          </a>
        )}
      </p>

      {!isHub ? <OnTheGroundBlock data={data} /> : null}
      {!isHub ? <StakesBlock data={data} /> : null}
      {mansfield}
      {!isHub && avalanche !== undefined ? <SnowAvalancheBlock data={avalanche} adirondackPlace={adirondackPlace} /> : null}

      {placeName ? (
        <CollapsibleSection
          title="Recent snowfall reports"
          subtitle={`Local Storm Reports (LSR) · ${lsrDef.org} · within ${LOCAL_SNOW_RADIUS_MI} mi, past 14 days`}
        >
          {data.lsrSnow.length ? (
            <ul className="space-y-1 text-xs">
              {data.lsrSnow.slice(0, 25).map((e) => (
                <li key={e.id}>
                  {e.distanceMi?.toFixed(1) ?? '—'} mi · {formatEt(e.valid)} · {e.city ?? '—'}, {e.county ?? ''}{' '}
                  {e.state ?? ''} · {e.magnitude ?? '—'} {e.unit ?? ''}{' '}
                  {e.remark && !/^[\s&$]*$/.test(e.remark) ? `· ${e.remark}` : ''}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm">No nearby snowfall LSRs in the past 14 days.</p>
          )}
          <SourceReceipt org={lsrDef.org} product="Local Storm Reports (LSR)" href={lsrDef.url} />
        </CollapsibleSection>
      ) : null}

      {data.pns ? (
        <CollapsibleSection
          title="Office snowfall bulletin"
          subtitle={`Public Information Statement (PNS) · ${shortOrg(pnsDef.org)} · snowfall only`}
          defaultOpen={false}
        >
          <ul className="space-y-1 text-xs">
            {data.pns.parsedLines.slice(0, 30).map((line, i) => (
              <li key={i}>
                <span className="font-bold">{line.location}</span> · {line.amount} · {line.timeLabel}
                {line.provider ? ` · ${line.provider}` : ''}
              </li>
            ))}
          </ul>
          {data.pns.issuanceTime ? (
            <p className="mt-2 text-xs text-ink-2">Bulletin issued {formatEt(data.pns.issuanceTime)} ET (snowfall rows only).</p>
          ) : null}
          <SourceReceipt org={pnsDef.org} product="Public Information Statement (PNS)" at={data.pns.issuanceTime} href={pnsDef.url} />
        </CollapsibleSection>
      ) : null}

      {data.eventTotalSnow ? (
        <CollapsibleSection
          title="Event total snow accumulation"
          subtitle={`NWS forecast graphic · ${shortOrg(data.eventTotalSnow.operator)} · WFO ${data.eventTotalSnow.office}`}
          defaultOpen={false}
        >
          <p className="text-xs text-ink-2">
            Storm-total snowfall forecast for this office&apos;s area — not a ground measurement.
            {data.eventTotalSnow.validLabel ? ` ${data.eventTotalSnow.validLabel}.` : ''}
            {data.eventTotalSnow.issuedAt
              ? ` Graphic last updated ${formatEt(data.eventTotalSnow.issuedAt)} ET${data.eventTotalSnow.fresh ? '' : ' · may be stale'}`
              : ' Graphic last-updated time not in HTTP headers.'}
          </p>
          <figure className="mt-2 space-y-1">
            <SnowRemoteImage
              src={data.eventTotalSnow.imageUrl}
              alt={`${data.eventTotalSnow.office} event total snow accumulation forecast`}
              sourceUrl={data.eventTotalSnow.winterPageUrl}
            />
          </figure>
          <SourceReceipt
            org={data.eventTotalSnow.operator}
            product={data.eventTotalSnow.product}
            at={data.eventTotalSnow.issuedAt}
            href={data.eventTotalSnow.winterPageUrl}
            linkLabel="NWS winter weather page"
          />
        </CollapsibleSection>
      ) : null}

      <OfficialMapsPanel bundle={data.officialForecastMaps} snowSubset />

      <SnowImageGrid
        title="Chance of snow (forecast)"
        product="Probabilistic Snowfall (PWPF)"
        org={WPC_PWPF_SNOW_DEF.org}
        sourceUrl={WPC_SNOW_PAGE_URL}
        images={data.wpcImages}
        defaultOpen={false}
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
        defaultOpen={false}
      />
      <SnowImageGrid
        title="Snow cover maps (river forecast center)"
        product="NERFC snow composites"
        org={NERFC_SNOW_OPS_DEF.org}
        sourceUrl={NERFC_SNOW_OPS_DEF.url}
        images={data.nerfcImages}
        modeled
        defaultOpen={false}
      />
    </>
  );
}