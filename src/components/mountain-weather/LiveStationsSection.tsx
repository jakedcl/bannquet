import { Card } from '@/components/hub/Card';
import { Notice } from '@/components/hub/Notice';
import { Tag } from '@/components/hub/Button';
import { CollapsibleSection } from '@/components/mountain-weather/CollapsibleSection';
import { SourceErrorNote } from '@/components/mountain-weather/SourceErrorNote';
import { ReadingGrid, ReadingTile, SourceReceipt } from '@/components/mountain-weather/kit';
import type { MeasuredStation } from '@/lib/mountain-weather/measured-conditions';
import type { PlaceStationLink } from '@/lib/mountain-weather/place-stations';
import type { PlaceLiveData } from '@/lib/mountain-weather/read-place-live';
import { ASRC_WHITEFACE_TIMELAPSE_DEF } from '@/lib/mountain-weather/readers/asrc-whiteface-timelapse';
import { formatColumnValue } from '@/lib/mountain-weather/station-columns';
import { elapsedText, stationPagePath, stationSourceLink } from '@/lib/mountain-weather/station-links';

type PlaceInfo = { isBase: boolean };

/** "2.7 mi away · 4,080 ft · 1,207 ft lower than this summit · location approximate". */
function placement(link: PlaceStationLink, place: PlaceInfo): string {
  const parts = [link.distanceMi < 0.1 ? 'Right here' : `${link.distanceMi} mi away`];
  if (link.stationElevationFt !== null) parts.push(`${link.stationElevationFt.toLocaleString('en-US')} ft`);
  const gap = link.stationLowerByFt;
  const here = place.isBase ? 'this place' : 'this summit';
  if (gap !== null && Math.abs(gap) >= 100) parts.push(`${Math.abs(gap).toLocaleString('en-US')} ft ${gap > 0 ? 'lower' : 'higher'} than ${here}`);
  else if (gap !== null) parts.push(`about level with ${here}`);
  if (link.approximate) parts.push('location approximate');
  return parts.join(' · ');
}

function StationName({ link }: { link: PlaceStationLink }) {
  const source = stationSourceLink({ source: link.station.source, stationId: link.station.id, state: link.station.state });
  return (
    <p className="flex flex-wrap items-center gap-2">
      <a href={stationPagePath(link.station.id)} className="font-bold underline">
        {link.station.name}
      </a>
      <Tag kind="outline">{link.station.tag}</Tag>
      <span className="text-caption text-ink-2">{source.label}</span>
    </p>
  );
}

function whenText(reading: MeasuredStation): string {
  if (reading.undated || reading.ageMinutes === null) return 'The source gives no time for this reading.';
  return `Reported ${elapsedText(reading.ageMinutes)} ago.`;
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
      <p className="mt-1 text-caption text-ink-2">{placement(link, place)}</p>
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
        {reading ? (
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
              <p className="text-caption text-ink-2">{placement(link, place)}</p>
              <p className="mt-1">{when ? `${bits.length ? bits.join(', ') : 'Report has no snow or precipitation'} (${when})` : 'No report lately.'}</p>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function WhitefaceTimelapse({ result }: { result: NonNullable<PlaceLiveData['whitefaceTimelapse']> }) {
  const def = ASRC_WHITEFACE_TIMELAPSE_DEF;
  return (
    <CollapsibleSection title="Whiteface summit camera" subtitle={`Timelapse · ${def.org}`} defaultOpen>
      {result.status === 'error' || !result.data ? (
        <SourceErrorNote label="Whiteface timelapse" href={result.sourceUrl ?? def.url} />
      ) : (
        <>
          <video className="max-h-72 w-full well bg-black" controls playsInline preload="metadata" src={result.data.mp4Url}>
            Timelapse MP4
          </video>
          <p className="text-xs text-ink-2">
            Summit cam timelapse from UAlbany ASRC.{' '}
            <a href={result.data.dashboardUrl} className="font-bold underline" target="_blank" rel="noopener noreferrer">
              ASRC Whiteface dashboard
            </a>
          </p>
        </>
      )}
      <SourceReceipt
        org={def.org}
        product="Whiteface summit timelapse"
        at={result.issuedAt}
        verb="updated"
        status={result.status}
        expectedEveryHours={def.expectedEveryHours}
        href={result.sourceUrl}
      />
    </CollapsibleSection>
  );
}

/**
 * The Live tab's stations: stations at the place, or else the station closest in elevation and the nearest one;
 * observers on their own line; everything else within 10 mi as links. Rules: docs/internal/live-tab.md.
 */
export function LiveStationsSection({ data, place }: { data: PlaceLiveData; place: PlaceInfo }) {
  const { atPlace, closestInElevation, nearest, observers, others, fallback } = data.stations;
  const atWord = place.isBase ? 'At this place' : 'On the summit';
  const pushPicks = (into: Array<{ label: string; link: PlaceStationLink }>, ce: PlaceStationLink | null, n: PlaceStationLink | null) => {
    if (ce) into.push({ label: n ? 'Closest in elevation' : 'Closest in elevation and nearest', link: ce });
    if (n) into.push({ label: 'Nearest station', link: n });
  };
  const picks: Array<{ label: string; link: PlaceStationLink }> = [];
  if (atPlace.length > 0) for (const link of atPlace) picks.push({ label: atWord, link });
  else pushPicks(picks, closestInElevation, nearest);
  // When every station at the place is silent, show the picks among the others too, and say why.
  const atPlaceSilent = atPlace.length > 0 && atPlace.every((link) => !data.readings[link.station.id]);
  const fallbackPicks: Array<{ label: string; link: PlaceStationLink }> = [];
  if (atPlaceSilent && fallback) pushPicks(fallbackPicks, fallback.closestInElevation, fallback.nearest);
  const fallbackIds = new Set(fallbackPicks.map((p) => p.link.station.id));
  const listed = others.filter((link) => !fallbackIds.has(link.station.id));
  const unusedFallback = fallback && !atPlaceSilent ? [fallback.closestInElevation, fallback.nearest].filter((l): l is PlaceStationLink => l !== null) : [];
  const allOthers = [...unusedFallback, ...listed].sort((a, b) => a.distanceMi - b.distanceMi);

  return (
    <>
      <p className="text-meta text-ink-2">
        Live readings from weather stations. Each one says how far away it is and how much higher or lower than this{' '}
        {place.isBase ? 'place' : 'summit'}. A station is only called {place.isBase ? '"At this place"' : '"On the summit"'} when it is
        within 1 mile and 500 feet.
      </p>
      {!place.isBase && atPlace.length === 0 ? (
        <Notice>
          No weather station on this summit. The stations below are not on it. For the summit itself, use the Forecast tab.
        </Notice>
      ) : null}
      {data.unavailable.length > 0 ? <Notice tone="warn">Not answering right now: {data.unavailable.join(', ')}.</Notice> : null}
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
      {allOthers.length > 0 ? (
        <CollapsibleSection title={`All other stations within 10 mi (${allOthers.length})`} subtitle="Links to each station's page" defaultOpen={false}>
          <ul className="divide-y divide-hairline text-sm">
            {allOthers.map((link) => (
              <li key={link.station.id} className="py-2 first:pt-0 last:pb-0">
                <StationName link={link} />
                <p className="text-caption text-ink-2">{placement(link, place)}</p>
              </li>
            ))}
          </ul>
        </CollapsibleSection>
      ) : null}
      {data.whitefaceTimelapse ? <WhitefaceTimelapse result={data.whitefaceTimelapse} /> : null}
    </>
  );
}
