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
  const { level, ago } = reading?.observedAt
    ? freshnessOf(reading.observedAt)
    : { level: 'unknown' as const, ago: null };
  const dot =
    level === 'fresh' ? 'bg-ok' : level === 'aging' ? 'bg-yellow-deep' : level === 'stale' ? 'bg-stale' : 'bg-stale';

  const tiles: Array<{ label: string; value: string; sub?: string }> = [];
  if (reading?.columns) {
    if (reading.columns.humidity !== undefined)
      tiles.push({ label: 'Humidity', value: formatColumnValue('humidity', reading.columns.humidity) });
    if (reading.columns.pressure !== undefined)
      tiles.push({ label: 'Pressure', value: formatColumnValue('pressure', reading.columns.pressure) });
  }
  if (reading && reading.windChill !== null) tiles.push({ label: 'Feels like', value: `${reading.windChill}°F` });

  const temp = reading?.temperature;
  const wind = reading?.windSpeed;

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
            <Tag kind="outline" className="normal-case tracking-normal">
              {stationCompactTag(link)}
            </Tag>
            <StationTypeTag tag={link.station.tag} />
            <Tag kind="outline" className="normal-case tracking-normal">
              {source.label}
            </Tag>
          </div>
        </div>
        {reading && !reading.fromStore ? (
          <span className="flex shrink-0 items-center gap-1 text-caption text-ink-2">
            <span className={`h-2 w-2 rounded-full ${dot}`} aria-hidden />
            {ago ?? 'Live'}
          </span>
        ) : null}
      </div>
      <div className={`mt-3 flex flex-wrap items-baseline gap-3 ${reading?.stale ? 'opacity-60' : ''}`}>
        <p className="text-display font-bold tabular-nums">{temp != null ? `${temp}°` : '—'}</p>
        <p className="text-stat font-bold tabular-nums">
          {wind != null ? `${wind} mph` : '—'}
          {reading?.windGust != null ? <span className="text-caption font-normal text-ink-2"> gust {reading.windGust}</span> : null}
        </p>
      </div>
      {reading?.fromStore && reading.ageMinutes != null ? (
        <p className="mt-2 text-caption text-ink-2">
          <span className="font-bold text-ink">{storedReadingLine(elapsedText(reading.ageMinutes), reading.fromStoreReason)}.</span>{' '}
          Not current.
        </p>
      ) : reading ? (
        <p className="mt-2 text-caption text-ink-2">
          {reading.stale ? <span className="font-bold text-ink">Old report. </span> : null}
          <ObservationAgeText reading={reading} />
        </p>
      ) : (
        <p className="mt-2 text-sm">Not reporting right now.</p>
      )}
      {tiles.length > 0 ? (
        <details className="mt-3 group">
          <summary className="btn btn-sm list-none [&::-webkit-details-marker]:hidden">More readings</summary>
          <div className="mt-2">
            <ReadingGrid>
              {tiles.map((tile) => (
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