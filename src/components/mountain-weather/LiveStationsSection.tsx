import { LiveAge } from '@/components/weather/LiveAge';
import { Tag } from '@/components/hub/Button';
import { Notice } from '@/components/hub/Notice';
import { Icon } from '@/components/icons/Icon';
import { SeeMoreToggle } from '@/components/mountain-weather/SeeMoreToggle';
import { freshnessOf } from '@/components/mountain-weather/kit';
import type { MeasuredStation } from '@/lib/mountain-weather/measured-conditions';
import { RULES } from '@/lib/mountain-weather/place-stations';
import type { PlaceLiveData } from '@/lib/mountain-weather/read-place-live';
import { PlaceWebcamsGrid } from '@/components/mountain-weather/smart-card/PlaceWebcamsGrid';
import { ObservationAgeText } from '@/components/mountain-weather/ObservationAgeLine';
import { stationCompactTag } from '@/lib/mountain-weather/place-station-compact';
import {
  buildUnifiedPlaceStations,
  collectPlaceStationLinks,
  observerHasRecentReport,
  additionalSnowMetrics,
  unifiedStationIcon,
  type UnifiedPlaceStation,
  type UnifiedStationIcon,
} from '@/lib/mountain-weather/place-unified-stations';
import {
  observerWeatherHeadline,
  observerPlaceCardMoreTiles,
  observerPlaceCardReadings,
  stationCardHero,
  stationCardInlineMeta,
  stationCardInlineReadings,
  stationCardMoreTiles,
} from '@/lib/mountain-weather/station-smart-card';
import { elapsedText, stationPagePath, stationSourceLink } from '@/lib/mountain-weather/station-links';
import { storedReadingLine } from '@/lib/mountain-weather/station-store-merge';
import {
  formatSnowAgeAgo,
  snowGroundReadingLine,
  snowRowCompactMeta,
} from '@/lib/mountain-weather/snow-place-ground';
import type { SnowGroundReading } from '@/lib/mountain-weather/snow-types';
import { PlaceRadarSnowMapsStrip } from '@/components/mountain-weather/PlaceRadarSnowMapsStrip';
import type { PlaceMapsData } from '@/lib/mountain-weather/map-types';
import type { MountainPlace } from '@/lib/mountain-weather/places';

type PlaceInfo = { isBase: boolean };

/** Same distance and height limits for weather stations (matched already) and snow-only rows. */
function rowIsAtPlace({ link, snow }: UnifiedPlaceStation): boolean {
  if (link) return link.atPlace;
  return (
    snow != null &&
    snow.distanceMi <= RULES.atPlace.miles &&
    snow.elevationDiffFt !== null &&
    Math.abs(snow.elevationDiffFt) <= RULES.atPlace.feet
  );
}

function StationName({ name, href, onSummit }: { name: string; href: string; onSummit: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <a href={href} className="text-sm font-bold leading-tight underline">
        {name}
      </a>
      {onSummit ? <Tag kind="green">Summit</Tag> : null}
    </div>
  );
}

function weatherPrimaryLine(hero: Extract<ReturnType<typeof stationCardHero>, { kind: 'weather' }>): string {
  const bits: string[] = [];
  if (hero.temp != null) bits.push(`${hero.temp}°F`);
  if (hero.wind != null) {
    bits.push(`${hero.wind} mph`);
    if (hero.gust != null && hero.gust > (hero.wind ?? 0)) bits.push(`gust ${hero.gust}`);
  }
  return bits.join(' · ');
}

function stationFreshnessDot(reading: MeasuredStation | undefined): string {
  if (!reading || reading.stale) return 'bg-stale';
  const { level } = reading.observedAt ? freshnessOf(reading.observedAt) : { level: 'unknown' as const };
  if (level === 'fresh') return 'bg-ok';
  if (level === 'aging') return 'bg-yellow-deep';
  return 'bg-stale';
}

function snowFreshnessDot(snow: SnowGroundReading): string {
  return snow.stale || snow.fields.length === 0 ? 'bg-stale' : 'bg-ok';
}

function metricGrid(rows: { label: string; value: string }[]) {
  if (rows.length === 0) return null;
  return (
    <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-caption leading-tight text-ink-2">
      {rows.map((row) => (
        <li key={row.label}>
          <span className="text-ink-3">{row.label}</span>{' '}
          <span className="font-bold tabular-nums text-ink">{row.value}</span>
        </li>
      ))}
    </ul>
  );
}

function MetaWithIcon({ icon, text }: { icon: UnifiedStationIcon; text: string }) {
  return (
    <p className="mt-0.5 flex items-start gap-1.5 text-caption leading-tight text-ink-2">
      <Icon name={icon} className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-3" strokeWidth={2} />
      <span className="min-w-0">{text}</span>
    </p>
  );
}

function StationFooter({
  reading,
  snow,
  moreTiles,
  pagePath,
  hasSnowFallback = false,
}: {
  reading: MeasuredStation | undefined;
  snow: SnowGroundReading | null;
  moreTiles: { label: string; value: string }[];
  pagePath: string;
  hasSnowFallback?: boolean;
}) {
  const snowAge = snow ? formatSnowAgeAgo(snow.ageMinutes) : null;

  if (reading?.fromStore && reading.ageMinutes != null) {
    return (
      <p className="mt-1.5 text-caption leading-tight text-ink-2">
        <span className="font-bold text-ink">
          {storedReadingLine(elapsedText(reading.ageMinutes), reading.fromStoreReason)}.
        </span>{' '}
        Not current.
      </p>
    );
  }

  return (
    <footer className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-caption leading-tight text-ink-2">
      {reading ? (
        <>
          {!reading.fromStore ? (
            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${stationFreshnessDot(reading)}`} aria-hidden />
          ) : null}
          <ObservationAgeText reading={reading} />
        </>
      ) : snow ? (
        <>
          <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${snowFreshnessDot(snow)}`} aria-hidden />
          <span>{snowAge ?? 'No report lately'}</span>
          <span>{snow.sourceHref ? <a className="underline" href={snow.sourceHref}>{snow.operator}</a> : snow.operator}</span>
        </>
      ) : hasSnowFallback ? null : <span>Not reporting</span>}
      {moreTiles.length > 0 ? (
        <details className="inline [&_summary]:list-none [&_summary::-webkit-details-marker]:hidden">
          <summary className="cursor-pointer font-bold text-ink-2 underline">More readings</summary>
          <ul className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-caption">
            {moreTiles.map((tile) => (
              <li key={tile.label}>
                <span className="text-ink-3">{tile.label}</span>{' '}
                <span className="font-bold tabular-nums text-ink">{tile.value}</span>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
      <a href={pagePath} className="font-bold text-ink underline">
        Station ›
      </a>
    </footer>
  );
}

function UnifiedStationRow({ row, place }: { row: UnifiedPlaceStation; place: PlaceInfo }) {
  const icon = unifiedStationIcon(row);
  const reading = row.reading;
  const link = row.link;
  const snow = row.snow;
  const name = link?.station.name ?? snow?.name ?? row.stationId;
  const pagePath = link || snow?.stationId !== row.stationId
    ? stationPagePath(row.stationId)
    : (snow.href ?? stationPagePath(row.stationId));
  const onSummit = !place.isBase && rowIsAtPlace(row);
  const faded = reading?.stale || snow?.stale ? 'opacity-60' : '';

  if (row.isObserver) {
    const fallback = reading?.snowDepthFallback;
    const observerReading = reading && fallback ? { ...reading, snowDepthIn: null } : reading;
    const metrics = observerReading ? observerPlaceCardReadings(observerReading) : [];
    const moreTiles = reading ? observerPlaceCardMoreTiles(reading) : [];
    const headline = reading ? observerWeatherHeadline(reading) : '';
    const hasReport = observerHasRecentReport(observerReading);
    const snowReport = !hasReport && !fallback && snow?.fields.length ? snow : null;
    const meta = link ? `${stationCompactTag(link)} · Observer` : snow ? snowRowCompactMeta(snow) : 'Observer';

    return (
      <li className="px-2.5 py-2.5 first:pt-3 last:pb-3 sm:px-3">
        <div className="min-w-0">
          <StationName name={name} href={pagePath} onSummit={onSummit} />
          <MetaWithIcon icon={icon} text={meta} />
        </div>
        {hasReport ? (
          <>
            {headline ? (
              <p className={`mt-1 text-base font-bold tabular-nums leading-tight ${faded}`}>{headline}</p>
            ) : null}
            {metricGrid(metrics)}
          </>
        ) : snowReport ? (
          <p className={`mt-1 text-base font-bold tabular-nums leading-tight ${faded}`}>{snowGroundReadingLine(snowReport)}</p>
        ) : !fallback ? (
          <p className={`mt-1 text-base font-bold tabular-nums leading-tight text-ink-2 ${faded}`}>No report lately.</p>
        ) : null}
        {fallback && reading?.snowDepthIn != null ? (
          <p className={`mt-1 text-caption ${fallback.stale ? 'opacity-60' : ''}`}>
            Snow depth <strong>{reading.snowDepthIn} in</strong> · <a className="underline" href={fallback.href}>NOHRSC</a>
            {' · '}<LiveAge observedAt={fallback.observedAt} />
          </p>
        ) : null}
        <StationFooter reading={hasReport ? reading : undefined} snow={fallback ? null : snow} moreTiles={moreTiles} pagePath={pagePath} hasSnowFallback={Boolean(fallback)} />
      </li>
    );
  }

  const hero = stationCardHero(reading);
  const source = link
    ? stationSourceLink({
        source: link.station.source,
        stationId: link.station.id,
        state: link.station.state,
      })
    : null;
  const badge = link?.atPlace && place.isBase ? 'At this place' : null;
  const metaParts = link && source ? stationCardInlineMeta(link, badge, source.label) : [];
  const metaText =
    metaParts.length > 0
      ? metaParts.join(' · ')
      : snow
        ? snowRowCompactMeta(snow)
        : link
          ? stationCompactTag(link)
          : '';

  const inlineMetrics = (() => {
    const base =
      hero.kind === 'weather'
        ? [...hero.extras]
        : hero.kind === 'readings' && reading
          ? stationCardInlineReadings(reading).filter((r) => r.label !== hero.primary.label)
          : [];
    if (!snow || hero.kind === 'empty') return base;
    const shown = hero.kind === 'readings' ? [hero.primary, ...base] : base;
    return [...base, ...additionalSnowMetrics(snow, shown, reading?.snowDepthIn != null)];
  })();

  const moreTiles = reading ? stationCardMoreTiles(reading) : [];
  const statGrid = inlineMetrics.length > 0 ? metricGrid(inlineMetrics) : null;

  const snowPrimary = snow && snow.fields.length > 0 ? snowGroundReadingLine(snow) : '';
  const showSnowPrimary = hero.kind === 'empty' && snowPrimary.length > 0;

  return (
    <li className="px-2.5 py-2.5 first:pt-3 last:pb-3 sm:px-3">
      <div className="min-w-0">
        <StationName name={name} href={pagePath} onSummit={onSummit} />
        {metaText ? <MetaWithIcon icon={icon} text={metaText} /> : null}
      </div>

      {hero.kind === 'weather' ? (
        <p className={`mt-1 text-base font-bold tabular-nums leading-tight ${faded}`}>{weatherPrimaryLine(hero) || '—'}</p>
      ) : null}
      {hero.kind === 'readings' ? (
        <p className={`mt-1 text-base font-bold tabular-nums leading-tight ${faded}`}>
          {hero.primary.value}
          <span className="ml-1.5 text-caption font-bold text-ink-2">{hero.primary.label}</span>
        </p>
      ) : null}
      {showSnowPrimary ? (
        <p className={`mt-1 text-base font-bold tabular-nums leading-tight ${faded}`}>{snowPrimary}</p>
      ) : null}
      {hero.kind === 'empty' && !showSnowPrimary ? (
        <p className={`mt-1 text-base font-bold tabular-nums leading-tight text-ink-2 ${faded}`}>
          {reading ? '—' : snow ? 'No report lately.' : '—'}
        </p>
      ) : null}
      {statGrid}

      <StationFooter reading={reading} snow={snow} moreTiles={moreTiles} pagePath={pagePath} />
    </li>
  );
}

function UnifiedStationList({ rows, place }: { rows: UnifiedPlaceStation[]; place: PlaceInfo }) {
  if (rows.length === 0) return null;
  return (
    <ul className="divide-y divide-hairline">
      {rows.map((row) => (
        <UnifiedStationRow key={row.stationId} row={row} place={place} />
      ))}
    </ul>
  );
}

/**
 * Place page: webcams, radar strip, and one unified stations list (weather + snow depth + observers).
 */
export function LiveStationsSection({
  data,
  place,
  mapPlace,
  mapsData,
  snowGroundRows,
}: {
  data: PlaceLiveData;
  place: PlaceInfo;
  mapPlace: MountainPlace;
  mapsData: PlaceMapsData;
  snowGroundRows?: SnowGroundReading[] | null;
  nohrscTableUrl?: string | null;
}) {
  const { atPlace } = data.stations;
  const collected = collectPlaceStationLinks(data);
  const { preview, rest } = buildUnifiedPlaceStations(data, snowGroundRows);
  const totalHidden = rest.length;
  const hasStationHere = atPlace.length > 0 || [...preview, ...rest].some(rowIsAtPlace);

  return (
    <div className="space-y-0 px-0 py-0">
      <PlaceWebcamsGrid webcams={data.webcams} />
      <PlaceRadarSnowMapsStrip data={mapsData} place={mapPlace} />
      <section id="live" className="panel scroll-mt-20">
        <header className="border-b border-hairline px-2.5 py-2 sm:px-3 sm:py-2.5">
          <h2 className="flex items-center gap-1.5 font-heading text-tag font-bold uppercase tracking-wide text-ink-2">
            <Icon name="station" className="h-4 w-4 shrink-0 text-ink-3" label="Weather stations" />
            {hasStationHere ? 'Stations' : 'Nearby stations'}
          </h2>
        </header>
        <div className="space-y-3 px-0 py-2 sm:py-2.5">
          {collected.noStation ? (
            <Notice>
              No live station within {RULES.nearestMaxMiles} miles. Use the forecast above for modeled conditions.
            </Notice>
          ) : null}
          {data.unavailable.length > 0 ? (
            <Notice tone="warn">Not answering right now: {data.unavailable.join(', ')}.</Notice>
          ) : null}
          {collected.atPlaceSilent && collected.fallbackPicks.length > 0 ? (
            <Notice>Summit station quiet — showing nearest alternatives.</Notice>
          ) : null}
          {preview.length > 0 || totalHidden > 0 ? (
            <SeeMoreToggle
              moreLabel={totalHidden > 0 ? `See more stations (${totalHidden})` : 'See more stations'}
              hidden={totalHidden > 0 ? <UnifiedStationList rows={rest} place={place} /> : null}
            >
              <UnifiedStationList rows={preview} place={place} />
            </SeeMoreToggle>
          ) : null}
        </div>
      </section>
    </div>
  );
}