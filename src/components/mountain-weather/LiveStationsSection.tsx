import { Notice } from '@/components/hub/Notice';
import { CollapsibleSection } from '@/components/mountain-weather/CollapsibleSection';
import { freshnessOf } from '@/components/mountain-weather/kit';
import type { MeasuredStation } from '@/lib/mountain-weather/measured-conditions';
import { RULES, type PlaceStationLink } from '@/lib/mountain-weather/place-stations';
import type { PlaceLiveData } from '@/lib/mountain-weather/read-place-live';
import { PlaceWebcamsGrid } from '@/components/mountain-weather/smart-card/PlaceWebcamsGrid';
import { formatColumnValue } from '@/lib/mountain-weather/station-columns';
import { ObservationAgeText } from '@/components/mountain-weather/ObservationAgeLine';
import { stationCompactTag } from '@/lib/mountain-weather/place-station-compact';
import {
  stationCardHero,
  stationCardInlineMeta,
  stationCardMoreTiles,
} from '@/lib/mountain-weather/station-smart-card';
import { elapsedText, stationPagePath, stationSourceLink } from '@/lib/mountain-weather/station-links';
import { storedReadingLine } from '@/lib/mountain-weather/station-store-merge';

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
  const { level } = reading?.observedAt ? freshnessOf(reading.observedAt) : { level: 'unknown' as const };
  const dot =
    level === 'fresh' ? 'bg-ok' : level === 'aging' ? 'bg-yellow-deep' : level === 'stale' ? 'bg-stale' : 'bg-stale';

  const hero = stationCardHero(reading);
  const metaParts = stationCardInlineMeta(link, badge, source.label);
  const moreTiles = stationCardMoreTiles(reading);
  const faded = reading?.stale ? 'opacity-60' : '';

  const statGrid =
    hero.kind === 'weather' && hero.extras.length > 0 ? (
      <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-caption leading-tight text-ink-2">
        {hero.extras.slice(0, 6).map((row) => (
          <li key={row.label}>
            <span className="text-ink-3">{row.label}</span>{' '}
            <span className="font-bold tabular-nums text-ink">{row.value}</span>
          </li>
        ))}
      </ul>
    ) : null;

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
          {hero.secondary ? (
            <span className="ml-2 text-caption font-normal text-ink-2">
              {hero.secondary.label} {hero.secondary.value}
            </span>
          ) : null}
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

  return (
    <li className="px-2.5 py-2.5 first:pt-3 last:pb-3 sm:px-3">
      <a href={stationPagePath(link.station.id)} className="text-sm font-bold underline">
        {link.station.name}
      </a>
      <p className="mt-0.5 text-caption text-ink-2">
        {stationCompactTag(link)} · Observer
      </p>
      <p className="mt-1 text-caption leading-snug text-ink">
        {when ? `${bits.length ? bits.join(', ') : 'No snow or precip in report'} (${when})` : 'No report lately.'}
      </p>
    </li>
  );
}

function FlatStationList({
  rows,
  place,
  readings,
}: {
  rows: PlaceStationLink[];
  place: PlaceInfo;
  readings: PlaceLiveData['readings'];
}) {
  if (rows.length === 0) return null;
  return (
    <div className="panel overflow-hidden">
      <ul className="divide-y divide-hairline">
        {rows.map((link) => (
          <StationLiveRow key={link.station.id} link={link} reading={readings[link.station.id]} place={place} />
        ))}
      </ul>
    </div>
  );
}

/**
 * Now tab: flat station rows, webcams, and observer reports.
 */
export function LiveStationsSection({ data, place }: { data: PlaceLiveData; place: PlaceInfo }) {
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
  const primaryCards = [...picks, ...fallbackPicks, ...snowDepthNear];

  return (
    <div className="space-y-3">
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
      <FlatStationList rows={primaryCards} place={place} readings={data.readings} />
      {observers.length > 0 ? (
        <section>
          <h3 className="mb-1.5 font-heading text-tag font-bold uppercase tracking-wide text-ink-2">Observer reports</h3>
          <div className="panel overflow-hidden">
            <ul className="divide-y divide-hairline">
              {observers.map((link) => (
                <ObserverLiveRow key={link.station.id} link={link} reading={data.readings[link.station.id]} />
              ))}
            </ul>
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
              <li key={link.station.id} className="py-1.5 first:pt-0 last:pb-0">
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