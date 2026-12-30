import { LiveAge } from '@/components/weather/LiveAge';
import { Notice } from '@/components/hub/Notice';
import { freshnessOf } from '@/components/mountain-weather/kit';
import { canonicalStationId } from '@/lib/mountain-weather/coop-nohrsc-merge';
import { RULES, stationIdsToRead } from '@/lib/mountain-weather/place-stations';
import type { PlaceLiveData } from '@/lib/mountain-weather/read-place-live';
import { StationKindLine } from '@/components/mountain-weather/StationKindLine';
import { PlaceWebcamsGrid } from '@/components/mountain-weather/smart-card/PlaceWebcamsGrid';
import { THUMB_CARD_CLASS, THUMB_TITLE_CLASS } from '@/components/mountain-weather/smart-card/ThumbGrid';
import { ThumbRow } from '@/components/mountain-weather/smart-card/ThumbRow';
import { stationCardKind, stationCardView, stationDisplayName, stationWhere, type StationCardView } from '@/lib/mountain-weather/station-card';
import {
  buildUnifiedPlaceStations,
  collectPlaceStationLinks,
  type UnifiedPlaceStation,
} from '@/lib/mountain-weather/place-unified-stations';
import { stationPagePath } from '@/lib/mountain-weather/station-links';
import type { SnowGroundReading } from '@/lib/mountain-weather/snow-types';
import { PlaceRadarSnowMapsStrip } from '@/components/mountain-weather/PlaceRadarSnowMapsStrip';
import type { PlaceMapsData } from '@/lib/mountain-weather/map-types';
import type { MountainPlace } from '@/lib/mountain-weather/places';
import { PlaceAlsoSeeRow } from '@/components/mountain-weather/PlaceAlsoSeeRow';
import type { PlaceAlsoSeeLink } from '@/lib/mountain-weather/place-also-see';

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

function stationHref({ stationId, link, snow }: UnifiedPlaceStation): string {
  return link || snow?.stationId !== stationId ? stationPagePath(stationId) : (snow.href ?? stationPagePath(stationId));
}

function stationName({ stationId, link, snow }: UnifiedPlaceStation): string {
  return stationDisplayName(link?.station.name ?? snow?.name ?? stationId);
}

function freshnessDot(view: StationCardView): string {
  if (view.stale || view.notCurrent) return 'bg-stale';
  const { level } = view.observedAt ? freshnessOf(view.observedAt) : { level: 'unknown' as const };
  // Snow and observer reports come once a day, so half a day old is still today's reading.
  if (level === 'fresh' || (level !== 'unknown' && (view.source === 'Observer' || /snow/i.test(view.label ?? '')))) return 'bg-ok';
  return level === 'aging' ? 'bg-yellow-deep' : 'bg-stale';
}

/** Fresh snow is worth a line on the card. Precipitation and the rest are on the station's own page. */
const NEW_SNOW = /new snow|snowfall/i;

/** One station, small: what it is (live or not), name, main reading, then age, place and source. The rest is on its own page. */
export function StationCard({ row, view, place }: { row: UnifiedPlaceStation; view: StationCardView; place: PlaceInfo }) {
  const here = rowIsAtPlace(row);
  const badge = here ? (place.isBase ? 'At this place' : 'Summit') : null;
  const where = [badge, badge ? stationWhere(row).replace(/^0 mi( · )?/, '') : stationWhere(row)].filter(Boolean).join(' · ');
  const faded = view.stale || view.notCurrent ? 'opacity-60' : '';
  const newSnow = view.metrics.filter((m) => NEW_SNOW.test(m.label) && parseFloat(m.value) > 0);
  const number = 'text-sm font-bold tabular-nums text-ink';
  return (
    <a href={stationHref(row)} className={`${THUMB_CARD_CLASS} px-2 py-1.5 text-tag leading-tight text-ink-2`}>
      <StationKindLine {...stationCardKind(row, view)} dot={freshnessDot(view)} observedAt={view.observedAt} ageMinutes={view.ageMinutes} />
      <span className={`mt-0.5 block [overflow-wrap:anywhere] ${THUMB_TITLE_CLASS}`}>{stationName(row)}</span>
      <span className={`mt-0.5 block ${faded}`}>
        <span className={number}>{view.value}</span>
        {view.label || view.wind ? ` ${view.wind ?? view.label?.toLowerCase()}` : null}
      </span>
      {view.snowDepth ? (
        <span className={`block ${faded}`}>
          <span className={number}>{view.snowDepth}</span> snow depth
        </span>
      ) : null}
      {view.otherDepth ? (
        <span className="block">
          <span className={number}>{view.otherDepth.value}</span> snow depth, NOHRSC, <LiveAge observedAt={view.otherDepth.observedAt} />
        </span>
      ) : null}
      {newSnow.map((m) => (
        <span key={m.label} className={`block ${faded}`}>
          <span className={number}>{m.value}</span> {m.label.toLowerCase()}
        </span>
      ))}
      <span className="mt-auto block pt-1">
        {view.notCurrent ? 'Not live · ' : view.stale ? 'Late · ' : ''}
        {view.observedAt || view.ageMinutes !== null ? <LiveAge observedAt={view.observedAt} ageMinutes={view.ageMinutes} /> : 'time unknown'}
        {[where, row.isObserver ? '' : view.source].filter(Boolean).map((part) => ` · ${part}`).join('')}
      </span>
    </a>
  );
}

function StationCards({ rows, place }: { rows: UnifiedPlaceStation[]; place: PlaceInfo }) {
  return (
    <ThumbRow label="Stations">
      {rows.map((row) => {
        const view = stationCardView(row);
        return view ? (
          <li key={row.stationId}>
            <StationCard row={row} view={view} place={place} />
          </li>
        ) : null;
      })}
    </ThumbRow>
  );
}

function StationLinks({ label, rows }: { label: string; rows: UnifiedPlaceStation[] }) {
  if (rows.length === 0) return null;
  return (
    <p className="px-2.5 text-tag leading-relaxed text-ink-2 sm:px-3">
      {label}:{' '}
      {rows.map((row, i) => (
        <span key={row.stationId}>
          {i > 0 ? ' · ' : ''}
          <a href={stationHref(row)} className="underline">
            {stationName(row)}
          </a>
        </span>
      ))}
    </p>
  );
}

/**
 * Place page: webcams, radar strip, and one row of nearby station cards, ranked by fit to the place.
 */
export function LiveStationsSection({
  data,
  place,
  mapPlace,
  mapsData,
  snowGroundRows,
  alsoSee = [],
}: {
  data: PlaceLiveData;
  place: PlaceInfo;
  mapPlace: MountainPlace;
  mapsData: PlaceMapsData;
  snowGroundRows?: SnowGroundReading[] | null;
  nohrscTableUrl?: string | null;
  alsoSee?: PlaceAlsoSeeLink[];
}) {
  const { atPlace } = data.stations;
  const collected = collectPlaceStationLinks(data);
  const rows = buildUnifiedPlaceStations(data, snowGroundRows);
  const reporting = rows.filter((row) => stationCardView(row) !== null);
  const quiet = rows.filter((row) => stationCardView(row) === null);
  const askedIds = new Set(stationIdsToRead(data.stations).map(canonicalStationId));
  const wasAsked = (row: UnifiedPlaceStation) => row.snow !== null || askedIds.has(row.stationId);
  const hasStationHere = atPlace.length > 0 || rows.some(rowIsAtPlace);

  return (
    <div className="space-y-0 px-0 py-0">
      <PlaceWebcamsGrid webcams={data.webcams} />
      <PlaceRadarSnowMapsStrip data={mapsData} place={mapPlace} />
      <section id="live" className="scroll-mt-20 pb-2.5">
        <h3 className="px-2.5 py-2 font-heading text-tag font-bold uppercase tracking-wide text-ink-2 sm:px-3">
          {hasStationHere ? 'Stations' : 'Nearby stations'}
        </h3>
        <div className="space-y-2">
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
          {reporting.length > 0 ? <StationCards rows={reporting} place={place} /> : null}
          <StationLinks label="No recent report" rows={quiet.filter(wasAsked)} />
          {alsoSee.length > 0 ? (
            <div className="px-2.5 sm:px-3">
              <PlaceAlsoSeeRow links={alsoSee} />
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
