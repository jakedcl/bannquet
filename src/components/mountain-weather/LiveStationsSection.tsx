import { Card } from '@/components/hub/Card';
import { Notice } from '@/components/hub/Notice';
import { StationTypeTag } from '@/components/mountain-weather/StationTypeTag';
import { CollapsibleSection } from '@/components/mountain-weather/CollapsibleSection';
import { ReadingGrid, ReadingTile } from '@/components/mountain-weather/kit';
import type { MeasuredStation } from '@/lib/mountain-weather/measured-conditions';
import { RULES, type PlaceStationLink } from '@/lib/mountain-weather/place-stations';
import type { PlaceLiveData } from '@/lib/mountain-weather/read-place-live';
import { PlaceWebcamsSection } from '@/components/mountain-weather/PlaceWebcamsSection';
import { formatColumnValue } from '@/lib/mountain-weather/station-columns';
import { ObservationAgeText } from '@/components/mountain-weather/ObservationAgeLine';
import { stationPlacementLine } from '@/lib/mountain-weather/place-station-display';
import { elapsedText, stationPagePath, stationSourceLink } from '@/lib/mountain-weather/station-links';
import { storedReadingLine } from '@/lib/mountain-weather/station-store-merge';

type PlaceInfo = { isBase: boolean };

function StationName({ link }: { link: PlaceStationLink }) {
  const source = stationSourceLink({ source: link.station.source, stationId: link.station.id, state: link.station.state });
  return (
    <p className="flex flex-wrap items-center gap-2">
      <a href={stationPagePath(link.station.id)} className="font-bold underline">
        {link.station.name}
      </a>
      <StationTypeTag tag={link.station.tag} />
      <span className="text-caption text-ink-2">{source.label}</span>
    </p>
  );
}

function whenText(reading: MeasuredStation): React.ReactNode {
  return <ObservationAgeText reading={reading} />;
}

/** One picked station: its place relative to here, then its newest reading as the Stations table has it. */
function PickCard({ label, link, reading, place }: { label: string; link: PlaceStationLink; reading: MeasuredStation | undefined; place: PlaceInfo }) {
  const tiles: Array<{ label: string; value: string }> = [];
  if (reading) {
    if (reading.temperature !== null) tiles.push({ label: 'Temp', value: `${reading.temperature}°F` });
    if (reading.windSpeed !== null) tiles.push({ label: 'Wind', value: `${reading.windSpeed} mph` });
    if (reading.windGust !== null) tiles.push({ label: 'Gust', value: `${reading.windGust} mph` });
    // Only a feels-like the station itself reports; Bannquet never works one out.
    if (reading.windChill !== null) tiles.push({ label: 'Feels like', value: `${reading.windChill}°F` });
    if (reading.snowDepthIn != null) tiles.push({ label: 'Snow depth', value: `${reading.snowDepthIn} in` });
    if (reading.road?.pavementTempF != null) tiles.push({ label: 'Pavement', value: `${Math.round(reading.road.pavementTempF)}°F` });
    if (reading.road?.condition) tiles.push({ label: 'Road', value: reading.road.condition });
  }
  return (
    <Card title={label}>
      <StationName link={link} />
      <p className="mt-1 text-caption text-ink-2">{stationPlacementLine(link, place)}</p>
      {link.station.tag === 'Road' ? (
        <p className="mt-1 text-caption text-ink-2">
          A state road weather station beside a highway: wind and temperature can differ from the surrounding terrain.
        </p>
      ) : null}
      <div className="mt-3">
        {!reading ? (
          <p className="text-sm">Not reporting right now.</p>
        ) : (
          <div className={reading.stale ? 'opacity-60' : ''}>
            {tiles.length > 0 ? (
              <ReadingGrid>
                {tiles.map((tile) => (
                  <ReadingTile key={tile.label} label={tile.label} value={tile.value} />
                ))}
              </ReadingGrid>
            ) : (
              <p className="text-sm">No temperature or wind in its latest report.</p>
            )}
          </div>
        )}
        {reading?.fromStore && reading.ageMinutes != null ? (
          <p className="mt-2 text-caption text-ink-2">
            <span className="font-bold text-ink">{storedReadingLine(elapsedText(reading.ageMinutes), reading.fromStoreReason)}. </span>
            Not current.
          </p>
        ) : reading ? (
          <p className="mt-2 text-caption text-ink-2">
            {reading.stale ? <span className="font-bold text-ink">Old report, not current. </span> : null}
            {whenText(reading)}
          </p>
        ) : null}
      </div>
      <p className="mt-3 text-sm">
        <a href={stationPagePath(link.station.id)} className="font-bold underline">
          Everything this station reports ›
        </a>
      </p>
    </Card>
  );
}

/** Volunteers who report once a day: never a pick, listed on their own. */
function ObserversCard({ links, readings, place }: { links: PlaceStationLink[]; readings: PlaceLiveData['readings']; place: PlaceInfo }) {
  return (
    <Card title="Observer reports near here">
      <p className="text-caption text-ink-2">
        NWS cooperative observers: volunteers who report once a day, mostly snowfall, snow depth and precipitation.
      </p>
      <ul className="mt-2 divide-y divide-hairline text-sm">
        {links.map((link) => {
          const r = readings[link.station.id];
          const bits: string[] = [];
          if (r?.snowDepthIn != null) bits.push(`snow depth ${r.snowDepthIn} in`);
          if (r?.columns?.snowfallDay !== undefined) bits.push(`new snow ${formatColumnValue('snowfallDay', r.columns.snowfallDay)} in`);
          if (r?.columns?.precipDay !== undefined) bits.push(`precipitation ${formatColumnValue('precipDay', r.columns.precipDay)} in`);
          const when = r && r.ageMinutes !== null ? `${r.stale ? 'old report, ' : ''}${elapsedText(r.ageMinutes)} ago` : null;
          return (
            <li key={link.station.id} className="py-2 first:pt-0 last:pb-0">
              <StationName link={link} />
              <p className="text-caption text-ink-2">{stationPlacementLine(link, place)}</p>
              <p className="mt-1">{when ? `${bits.length ? bits.join(', ') : 'Report has no snow or precipitation'} (${when})` : 'No report lately.'}</p>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/**
 * The Live tab's stations: stations at the place, or else the station closest in elevation and the nearest one;
 * observers on their own line; everything else within 10 mi as links. Rules: docs/internal/live-tab.md.
 */
export function LiveStationsSection({ data, place }: { data: PlaceLiveData; place: PlaceInfo }) {
  const { atPlace, closestInElevation, nearest, observers, snowDepthNear, others, fallback } = data.stations;
  const atWord = place.isBase ? 'At this place' : 'On the summit';
  const pushPicks = (into: Array<{ label: string; link: PlaceStationLink }>, ce: PlaceStationLink | null, n: PlaceStationLink | null) => {
    if (ce) into.push({ label: n ? 'Closest in elevation' : 'Closest in elevation and nearest', link: ce });
    if (n) into.push({ label: 'Nearest station', link: n });
  };
  const picks: Array<{ label: string; link: PlaceStationLink }> = [];
  if (atPlace.length > 0) for (const link of atPlace) picks.push({ label: atWord, link });
  else pushPicks(picks, closestInElevation, nearest);
  // When every station at the place is silent, show the picks among the others too, and say why.
  // A saved reading is not live, so a place whose stations only have saved readings still gets the live picks nearby.
  const atPlaceSilent = atPlace.length > 0 && atPlace.every((link) => !data.readings[link.station.id] || data.readings[link.station.id].fromStore);
  const fallbackPicks: Array<{ label: string; link: PlaceStationLink }> = [];
  if (atPlaceSilent && fallback) pushPicks(fallbackPicks, fallback.closestInElevation, fallback.nearest);
  const fallbackIds = new Set(fallbackPicks.map((p) => p.link.station.id));
  const listed = others.filter((link) => !fallbackIds.has(link.station.id));
  const unusedFallback = fallback && !atPlaceSilent ? [fallback.closestInElevation, fallback.nearest].filter((l): l is PlaceStationLink => l !== null) : [];
  const allOthers = [...unusedFallback, ...listed].sort((a, b) => a.distanceMi - b.distanceMi);

  const noStation = atPlace.length === 0 && picks.length === 0;

  return (
    <>
      <p className="text-meta text-ink-2">
        Live readings from weather stations. Each one says how far away it is and how much higher or lower than this{' '}
        {place.isBase ? 'place' : 'summit'}. A station is only called {place.isBase ? '"At this place"' : '"On the summit"'} when it is
        within 1 mile and 500 feet.
      </p>
      {noStation ? (
        <Notice>
          No live station here. No weather station is within {RULES.nearestMaxMiles} miles of this {place.isBase ? 'place' : 'summit'}. For
          this {place.isBase ? 'place' : 'summit'}, use the Forecast tab.
        </Notice>
      ) : null}
      {!noStation && !place.isBase && atPlace.length === 0 ? (
        <Notice>
          No weather station on this summit. The stations below are not on it. For the summit itself, use the Forecast tab.
        </Notice>
      ) : null}
      {data.unavailable.length > 0 ? (
        <Notice tone="warn">
          Not answering right now: {data.unavailable.join(', ')}.
          {Object.values(data.readings).some((r) => r.fromStore) ? ' Their stations show the last saved reading, marked with its age; it is not current.' : ''}
        </Notice>
      ) : null}
      {picks.map(({ label, link }) => (
        <PickCard key={`${label}-${link.station.id}`} label={label} link={link} reading={data.readings[link.station.id]} place={place} />
      ))}
      {fallbackPicks.length > 0 ? (
        <>
          <Notice>
            The station {place.isBase ? 'at this place' : 'on this summit'} is not reporting right now, so the closest other stations are shown
            too. They are not on it.
          </Notice>
          {fallbackPicks.map(({ label, link }) => (
            <PickCard key={`fallback-${label}-${link.station.id}`} label={label} link={link} reading={data.readings[link.station.id]} place={place} />
          ))}
        </>
      ) : null}
      {observers.length > 0 ? <ObserversCard links={observers} readings={data.readings} place={place} /> : null}
      {snowDepthNear.length > 0 ? (
        <>
          <p className="text-meta text-ink-2">Snow depth from nearby table and SCAN stations (not used for wind or temperature picks).</p>
          {snowDepthNear.map((link) => (
            <PickCard
              key={`snow-${link.station.id}`}
              label="Snow depth nearby"
              link={link}
              reading={data.readings[link.station.id]}
              place={place}
            />
          ))}
        </>
      ) : null}
      {allOthers.length > 0 ? (
        <CollapsibleSection title={`All other stations within 10 mi (${allOthers.length})`} subtitle="Links to each station's page" defaultOpen={false}>
          <ul className="divide-y divide-hairline text-sm">
            {allOthers.map((link) => (
              <li key={link.station.id} className="py-2 first:pt-0 last:pb-0">
                <StationName link={link} />
                <p className="text-caption text-ink-2">{stationPlacementLine(link, place)}</p>
              </li>
            ))}
          </ul>
        </CollapsibleSection>
      ) : null}
      <PlaceWebcamsSection webcams={data.webcams} />
    </>
  );
}
