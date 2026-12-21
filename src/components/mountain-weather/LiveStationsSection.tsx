import { Notice } from '@/components/hub/Notice';
import { Tag } from '@/components/hub/Button';
import { StationTypeTag } from '@/components/mountain-weather/StationTypeTag';
import { CollapsibleSection } from '@/components/mountain-weather/CollapsibleSection';
import { ReadingGrid, ReadingTile, freshnessOf } from '@/components/mountain-weather/kit';
import type { MeasuredStation } from '@/lib/mountain-weather/measured-conditions';
import { RULES, type PlaceStationLink } from '@/lib/mountain-weather/place-stations';
import type { PlaceLiveData } from '@/lib/mountain-weather/read-place-live';
import { PlaceWebcamsGrid } from '@/components/mountain-weather/smart-card/PlaceWebcamsGrid';
import { formatColumnValue } from '@/lib/mountain-weather/station-columns';
import { ObservationAgeText } from '@/components/mountain-weather/ObservationAgeLine';
import { stationCompactTag } from '@/lib/mountain-weather/place-station-compact';
import {
  stationCardDistanceTag,
  stationCardHero,
  stationCardMoreTiles,
  stationCardShowTypeTag,
} from '@/lib/mountain-weather/station-smart-card';
import { elapsedText, stationPagePath, stationSourceLink } from '@/lib/mountain-weather/station-links';
import { storedReadingLine } from '@/lib/mountain-weather/station-store-merge';

type PlaceInfo = { isBase: boolean };

function summitBadge(link: PlaceStationLink, place: PlaceInfo): string | null {
  if (!link.atPlace) return null;
  return place.isBase ? 'At this place' : 'On summit';
}

function SmartStationCard({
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
  const { level } = reading?.observedAt ? freshnessOf(reading.observedAt) : { level: 'unknown' as const };
  const dot =
    level === 'fresh' ? 'bg-ok' : level === 'aging' ? 'bg-yellow-deep' : level === 'stale' ? 'bg-stale' : 'bg-stale';

  const hero = stationCardHero(reading);
  const distanceTag = stationCardDistanceTag(link, badge);
  const showTypeTag = stationCardShowTypeTag(link, badge);
  const moreTiles = stationCardMoreTiles(reading);

  return (
    <article className="panel flex h-full flex-col p-3 sm:p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <a href={stationPagePath(link.station.id)} className="font-bold underline">
            {link.station.name}
          </a>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {badge ? (
              <Tag kind="green" className="normal-case tracking-normal">
                {badge}
              </Tag>
            ) : null}
            {distanceTag ? (
              <Tag kind="outline" className="normal-case tracking-normal">
                {distanceTag}
              </Tag>
            ) : null}
            {showTypeTag ? <StationTypeTag tag={link.station.tag} /> : null}
            <Tag kind="outline" className="normal-case tracking-normal">
              {source.label}
            </Tag>
          </div>
        </div>
      </div>
      {hero.kind === 'weather' ? (
        <div className={`mt-3 space-y-2 ${reading?.stale ? 'opacity-60' : ''}`}>
          <div className="flex flex-wrap items-baseline gap-3">
            <p className="text-display font-bold tabular-nums">{hero.temp != null ? `${hero.temp}°` : '—'}</p>
            <p className="text-stat font-bold tabular-nums">
              {hero.wind != null ? `${hero.wind} mph` : '—'}
              {hero.gust != null ? (
                <span className="text-caption font-normal text-ink-2"> gust {hero.gust}</span>
              ) : null}
            </p>
          </div>
          {hero.extras.length > 0 ? (
            <ul className="flex flex-wrap gap-x-3 gap-y-1 text-meta text-ink-2">
              {hero.extras.slice(0, 4).map((row) => (
                <li key={row.label}>
                  <span className="text-ink-3">{row.label}: </span>
                  <span className="font-bold tabular-nums text-ink">{row.value}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
      {hero.kind === 'readings' ? (
        <div className={`mt-3 ${reading?.stale ? 'opacity-60' : ''}`}>
          <p className="text-display font-bold tabular-nums">{hero.primary.value}</p>
          <p className="text-meta font-bold text-ink-2">{hero.primary.label}</p>
          {hero.secondary ? (
            <p className="mt-1 text-meta text-ink-2">
              <span className="text-ink-3">{hero.secondary.label}: </span>
              <span className="font-bold tabular-nums text-ink">{hero.secondary.value}</span>
            </p>
          ) : null}
        </div>
      ) : null}
      {hero.kind === 'empty' && reading ? (
        <p className={`mt-3 text-display font-bold tabular-nums ${reading.stale ? 'opacity-60' : ''}`}>—</p>
      ) : null}
      {reading?.fromStore && reading.ageMinutes != null ? (
        <p className="mt-2 text-caption text-ink-2">
          <span className="font-bold text-ink">{storedReadingLine(elapsedText(reading.ageMinutes), reading.fromStoreReason)}.</span>{' '}
          Not current.
        </p>
      ) : reading ? (
        <p className="mt-2 flex flex-wrap items-center gap-1.5 text-caption text-ink-2">
          {!reading.fromStore ? <span className={`h-2 w-2 shrink-0 rounded-full ${dot}`} aria-hidden /> : null}
          <ObservationAgeText reading={reading} />
        </p>
      ) : (
        <p className="mt-2 text-sm">Not reporting right now.</p>
      )}
      {moreTiles.length > 0 ? (
        <details className="mt-3 group">
          <summary className="btn btn-sm list-none [&::-webkit-details-marker]:hidden">More readings</summary>
          <div className="mt-2">
            <ReadingGrid>
              {moreTiles.map((tile) => (
                <ReadingTile key={tile.label} label={tile.label} value={tile.value} sub={tile.sub} />
              ))}
            </ReadingGrid>
            <p className="mt-2 text-caption">
              <a href={source.href} className="font-bold underline" target="_blank" rel="noopener noreferrer">
                Source ›
              </a>
            </p>
          </div>
        </details>
      ) : null}
      <p className="mt-auto pt-3 text-sm">
        <a href={stationPagePath(link.station.id)} className="font-bold underline">
          Station page ›
        </a>
      </p>
    </article>
  );
}

function ObserverSmartCard({
  link,
  reading,
}: {
  link: PlaceStationLink;
  reading: MeasuredStation | undefined;
}) {
  const bits: string[] = [];
  if (reading?.snowDepthIn != null) bits.push(`snow depth ${reading.snowDepthIn} in`);
  if (reading?.columns?.snowfallDay !== undefined)
    bits.push(`new snow ${formatColumnValue('snowfallDay', reading.columns.snowfallDay)} in`);
  if (reading?.columns?.precipDay !== undefined)
    bits.push(`precip ${formatColumnValue('precipDay', reading.columns.precipDay)} in`);
  const when =
    reading && reading.ageMinutes !== null
      ? `${reading.stale ? 'old, ' : ''}${elapsedText(reading.ageMinutes)} ago`
      : null;
  const source = stationSourceLink({
    source: link.station.source,
    stationId: link.station.id,
    state: link.station.state,
  });

  return (
    <article className="panel p-3 sm:p-4">
      <a href={stationPagePath(link.station.id)} className="font-bold underline">
        {link.station.name}
      </a>
      <div className="mt-1 flex flex-wrap gap-1.5">
        <Tag kind="outline" className="normal-case tracking-normal">
          {stationCompactTag(link)}
        </Tag>
        <Tag kind="outline" className="normal-case tracking-normal">
          Observer
        </Tag>
        <Tag kind="outline" className="normal-case tracking-normal">
          {source.label}
        </Tag>
      </div>
      <p className="mt-2 text-sm">
        {when ? `${bits.length ? bits.join(', ') : 'No snow or precip in report'} (${when})` : 'No report lately.'}
      </p>
    </article>
  );
}

/**
 * Now tab: smart station cards, webcams, and observer reports.
 */
export function LiveStationsSection({ data, place }: { data: PlaceLiveData; place: PlaceInfo }) {
  const { atPlace, closestInElevation, nearest, observers, snowDepthNear, others, fallback } = data.stations;
  const atWord = place.isBase ? 'At this place' : 'On the summit';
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
  const primaryCards = [...picks, ...fallbackPicks, ...snowDepthNear];
  void atWord;

  return (
    <div className="space-y-4">
      {noStation ? (
        <Notice>
          No live station within {RULES.nearestMaxMiles} miles. Use the Forecast tab for modeled conditions.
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
      {primaryCards.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {primaryCards.map((link) => (
            <SmartStationCard key={link.station.id} link={link} reading={data.readings[link.station.id]} place={place} />
          ))}
        </div>
      ) : null}
      {observers.length > 0 ? (
        <section>
          <h3 className="mb-2 font-heading text-meta font-bold uppercase tracking-wide text-ink-2">Observer reports</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {observers.map((link) => (
              <ObserverSmartCard key={link.station.id} link={link} reading={data.readings[link.station.id]} />
            ))}
          </div>
        </section>
      ) : null}
      {allOthers.length > 0 ? (
        <CollapsibleSection
          title={`More stations within 10 mi (${allOthers.length})`}
          subtitle="Links to each station page"
          defaultOpen={false}
        >
          <ul className="divide-y divide-hairline text-sm">
            {allOthers.map((link) => (
              <li key={link.station.id} className="py-2 first:pt-0 last:pb-0">
                <a href={stationPagePath(link.station.id)} className="font-bold underline">
                  {link.station.name}
                </a>
                <p className="text-caption text-ink-2">{stationCompactTag(link)}</p>
              </li>
            ))}
          </ul>
        </CollapsibleSection>
      ) : null}
      <PlaceWebcamsGrid webcams={data.webcams} />
    </div>
  );
}