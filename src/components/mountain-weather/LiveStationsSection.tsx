import { Notice } from '@/components/hub/Notice';
import { SeeMoreToggle } from '@/components/mountain-weather/SeeMoreToggle';
import { freshnessOf } from '@/components/mountain-weather/kit';
import type { MeasuredStation } from '@/lib/mountain-weather/measured-conditions';
import { RULES, type PlaceStationLink } from '@/lib/mountain-weather/place-stations';
import type { PlaceLiveData } from '@/lib/mountain-weather/read-place-live';
import { PlaceWebcamsGrid } from '@/components/mountain-weather/smart-card/PlaceWebcamsGrid';
import { ObservationAgeText } from '@/components/mountain-weather/ObservationAgeLine';
import { stationCompactTag } from '@/lib/mountain-weather/place-station-compact';
import {
  observerPlaceCardHeadline,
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
  PlaceSnowGroundStationList,
  snowGroundRowsExcludingLivePicks,
} from '@/components/mountain-weather/PlaceSnowGroundStationList';
import type { SnowGroundReading } from '@/lib/mountain-weather/snow-types';
import { PlaceRadarSnowMapsStrip } from '@/components/mountain-weather/PlaceRadarSnowMapsStrip';
import type { PlaceMapsData } from '@/lib/mountain-weather/map-types';
import type { MountainPlace } from '@/lib/mountain-weather/places';

type PlaceInfo = { isBase: boolean };

function summitBadge(link: PlaceStationLink, place: PlaceInfo): string | null {
  if (!link.atPlace) return null;
  return place.isBase ? 'At this place' : 'On summit';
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

function StationLiveRow({
  link,
  reading,
  place,
}: {
  link: PlaceStationLink;
  reading: MeasuredStation | undefined;
  place: PlaceInfo;
}) {
  const source = stationSourceLink({
    source: link.station.source,
    stationId: link.station.id,
    state: link.station.state,
  });
  const badge = summitBadge(link, place);
  const dot = stationFreshnessDot(reading);

  const hero = stationCardHero(reading);
  const metaParts = stationCardInlineMeta(link, badge, source.label);
  const moreTiles = stationCardMoreTiles(reading);
  const faded = reading?.stale ? 'opacity-60' : '';

  const inlineMetrics =
    hero.kind === 'weather'
      ? hero.extras
      : hero.kind === 'readings' && reading
        ? stationCardInlineReadings(reading).filter((row) => row.label !== hero.primary.label)
        : [];
  const statGrid = inlineMetrics.length > 0 ? metricGrid(inlineMetrics) : null;

  return (
    <li className="px-2.5 py-2.5 first:pt-3 last:pb-3 sm:px-3">
      <div className="min-w-0">
        <a href={stationPagePath(link.station.id)} className="text-sm font-bold leading-tight underline">
          {link.station.name}
        </a>
        {metaParts.length > 0 ? (
          <p className="mt-0.5 text-caption leading-tight text-ink-2">{metaParts.join(' · ')}</p>
        ) : null}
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
      {hero.kind === 'empty' && reading ? (
        <p className={`mt-1 text-base font-bold tabular-nums ${faded}`}>—</p>
      ) : null}
      {statGrid}

      {reading?.fromStore && reading.ageMinutes != null ? (
        <p className="mt-1.5 text-caption leading-tight text-ink-2">
          <span className="font-bold text-ink">
            {storedReadingLine(elapsedText(reading.ageMinutes), reading.fromStoreReason)}.
          </span>{' '}
          Not current.
        </p>
      ) : (
        <footer className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-caption leading-tight text-ink-2">
          {reading ? (
            <>
              {!reading.fromStore ? <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} aria-hidden /> : null}
              <ObservationAgeText reading={reading} />
            </>
          ) : (
            <span>Not reporting</span>
          )}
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
          <a href={stationPagePath(link.station.id)} className="font-bold text-ink underline">
            Station ›
          </a>
        </footer>
      )}
    </li>
  );
}

function ObserverLiveRow({
  link,
  reading,
}: {
  link: PlaceStationLink;
  reading: MeasuredStation | undefined;
}) {
  const dot = stationFreshnessDot(reading);
  const faded = reading?.stale ? 'opacity-60' : '';
  const metrics = reading ? observerPlaceCardReadings(reading) : [];
  const moreTiles = reading ? observerPlaceCardMoreTiles(reading) : [];
  const headline = reading ? observerPlaceCardHeadline(reading) : '';
  const hasReport = reading && (headline.length > 0 || metrics.length > 0);

  return (
    <li className="px-2.5 py-2.5 first:pt-3 last:pb-3 sm:px-3">
      <div className="min-w-0">
        <a href={stationPagePath(link.station.id)} className="text-sm font-bold leading-tight underline">
          {link.station.name}
        </a>
        <p className="mt-0.5 text-caption leading-tight text-ink-2">
          {stationCompactTag(link)} · Observer
        </p>
      </div>

      {hasReport ? (
        <>
          {headline ? (
            <p className={`mt-1 text-base font-bold tabular-nums leading-tight ${faded}`}>{headline}</p>
          ) : null}
          {metricGrid(metrics)}
        </>
      ) : (
        <p className={`mt-1 text-base font-bold tabular-nums leading-tight text-ink-2 ${faded}`}>No report lately.</p>
      )}

      <footer className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-caption leading-tight text-ink-2">
        {reading ? (
          <>
            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} aria-hidden />
            <ObservationAgeText reading={reading} />
          </>
        ) : (
          <span>No report lately.</span>
        )}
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
        <a href={stationPagePath(link.station.id)} className="font-bold text-ink underline">
          Station ›
        </a>
      </footer>
    </li>
  );
}

function FlatStationList({
  liveRows,
  observerRows,
  place,
  readings,
}: {
  liveRows: PlaceStationLink[];
  observerRows: PlaceStationLink[];
  place: PlaceInfo;
  readings: PlaceLiveData['readings'];
}) {
  if (liveRows.length === 0 && observerRows.length === 0) return null;
  const sortedObservers = [...observerRows].sort((a, b) => a.distanceMi - b.distanceMi);
  return (
    <div className="overflow-hidden">
      <ul className="divide-y divide-hairline">
        {liveRows.map((link) => (
          <StationLiveRow key={link.station.id} link={link} reading={readings[link.station.id]} place={place} />
        ))}
        {sortedObservers.map((link) => (
          <ObserverLiveRow key={link.station.id} link={link} reading={readings[link.station.id]} />
        ))}
      </ul>
    </div>
  );
}

/**
 * Now tab: flat station rows, webcams, and observer reports.
 */
export function LiveStationsSection({
  data,
  place,
  mapPlace,
  mapsData,
  snowGroundRows,
  nohrscTableUrl,
}: {
  data: PlaceLiveData;
  place: PlaceInfo;
  mapPlace: MountainPlace;
  mapsData: PlaceMapsData;
  snowGroundRows?: SnowGroundReading[] | null;
  nohrscTableUrl?: string | null;
}) {
  const { atPlace, closestInElevation, nearest, observers, snowDepthNear, others, fallback } = data.stations;
  const pushPicks = (into: PlaceStationLink[], ce: PlaceStationLink | null, n: PlaceStationLink | null) => {
    if (ce) into.push(ce);
    if (n && n.station.id !== ce?.station.id) into.push(n);
  };
  const picks: PlaceStationLink[] = [];
  if (atPlace.length > 0) picks.push(...atPlace);
  else pushPicks(picks, closestInElevation, nearest);
  const atPlaceSilent =
    atPlace.length > 0 && atPlace.every((link) => !data.readings[link.station.id] || data.readings[link.station.id].fromStore);
  const fallbackPicks: PlaceStationLink[] = [];
  if (atPlaceSilent && fallback) pushPicks(fallbackPicks, fallback.closestInElevation, fallback.nearest);
  const fallbackIds = new Set(fallbackPicks.map((p) => p.station.id));
  const listed = others.filter((link) => !fallbackIds.has(link.station.id));
  const unusedFallback =
    fallback && !atPlaceSilent
      ? [fallback.closestInElevation, fallback.nearest].filter((l): l is PlaceStationLink => l !== null)
      : [];
  const allOthers = [...unusedFallback, ...listed].sort((a, b) => a.distanceMi - b.distanceMi);

  const noStation = atPlace.length === 0 && picks.length === 0;
  const primaryCards = [...picks, ...fallbackPicks];
  const previewStations = primaryCards.slice(0, 3);
  const moreStations = primaryCards.slice(3);

  const liveWeatherIds = new Set(
    [...primaryCards, ...allOthers, ...observers].map((link) => link.station.id),
  );
  const snowDepthRows = snowGroundRows?.length
    ? snowGroundRowsExcludingLivePicks(snowGroundRows, liveWeatherIds)
    : [];
  const snowDepthIdsShown = new Set(snowDepthRows.map((row) => row.stationId));
  const extraSnowDepthLinks = snowDepthNear.filter(
    (link) => !liveWeatherIds.has(link.station.id) && !snowDepthIdsShown.has(link.station.id),
  );

  return (
    <div className="space-y-0 px-0 py-0">
      <PlaceWebcamsGrid webcams={data.webcams} />
      <PlaceRadarSnowMapsStrip data={mapsData} place={mapPlace} />
      <section id="live" className="panel scroll-mt-20">
        <header className="border-b border-hairline px-2.5 py-2 sm:px-3 sm:py-2.5">
          <h2 className="font-heading text-tag font-bold uppercase tracking-wide text-ink-2">Live stations</h2>
        </header>
        <div className="space-y-3 px-0 py-2 sm:py-2.5">
      {noStation ? (
        <Notice>
          No live station within {RULES.nearestMaxMiles} miles. Use the forecast above for modeled conditions.
        </Notice>
      ) : null}
      {!noStation && !place.isBase && atPlace.length === 0 ? (
        <Notice>No station on this summit — picks below are nearby, not on the peak.</Notice>
      ) : null}
      {data.unavailable.length > 0 ? (
        <Notice tone="warn">Not answering right now: {data.unavailable.join(', ')}.</Notice>
      ) : null}
      {atPlaceSilent && fallbackPicks.length > 0 ? (
        <Notice>Summit station quiet — showing nearest alternatives.</Notice>
      ) : null}
      <SeeMoreToggle
        moreLabel={
          moreStations.length + allOthers.length > 0
            ? `See more stations (${moreStations.length + allOthers.length})`
            : 'See more stations'
        }
        hidden={
          moreStations.length + allOthers.length > 0 ? (
            <FlatStationList
              liveRows={[...moreStations, ...allOthers]}
              observerRows={[]}
              place={place}
              readings={data.readings}
            />
          ) : null
        }
      >
        <FlatStationList liveRows={previewStations} observerRows={observers} place={place} readings={data.readings} />
      </SeeMoreToggle>
      {snowDepthRows.length > 0 || extraSnowDepthLinks.length > 0 ? (
        <section className="border-t border-hairline">
          <h3 className="px-2.5 py-2 font-heading text-tag font-bold uppercase tracking-wide text-ink-2 sm:px-3">
            Snow depth stations
          </h3>
          {snowDepthRows.length > 0 ? (
            <PlaceSnowGroundStationList rows={snowDepthRows} nohrscTableUrl={nohrscTableUrl} />
          ) : null}
          {extraSnowDepthLinks.length > 0 ? (
            <FlatStationList liveRows={extraSnowDepthLinks} observerRows={[]} place={place} readings={data.readings} />
          ) : null}
        </section>
      ) : null}
        </div>
      </section>
    </div>
  );
}