import { LiveAge } from '@/components/weather/LiveAge';
import { Notice } from '@/components/hub/Notice';
import { Icon } from '@/components/icons/Icon';
import { freshnessOf } from '@/components/mountain-weather/kit';
import { canonicalStationId } from '@/lib/mountain-weather/coop-nohrsc-merge';
import { RULES, stationIdsToRead } from '@/lib/mountain-weather/place-stations';
import type { PlaceLiveData } from '@/lib/mountain-weather/read-place-live';
import { PlaceWebcamsGrid } from '@/components/mountain-weather/smart-card/PlaceWebcamsGrid';
import { THUMB_CARD_CLASS, THUMB_TITLE_CLASS } from '@/components/mountain-weather/smart-card/ThumbGrid';
import { ThumbRow } from '@/components/mountain-weather/smart-card/ThumbRow';
import { stationCardView, stationDisplayName, stationWhere, type StationCardView } from '@/lib/mountain-weather/station-card';
import {
  buildUnifiedPlaceStations,
  collectPlaceStationLinks,
  unifiedStationIcon,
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

/** One station, small: name, how far and how high, its main reading, and how old it is. The rest is on its own page. */
export function StationCard({
  row,
  view,
  place,
  featured = false,
}: {
  row: UnifiedPlaceStation;
  view: StationCardView;
  place: PlaceInfo;
  featured?: boolean;
}) {
  const here = rowIsAtPlace(row);
  const badge = here ? (place.isBase ? 'At this place' : 'Summit') : null;
  const where = [badge, badge ? stationWhere(row).replace(/^0 mi( · )?/, '') : stationWhere(row)].filter(Boolean).join(' · ');
  const faded = view.stale || view.notCurrent ? 'opacity-60' : '';
  if (featured) {
    return (
      <a
        href={stationHref(row)}
        className={`${THUMB_CARD_CLASS} justify-center gap-0.5 px-2 py-1.5 sm:aspect-video`}
      >
        <span className="flex items-start justify-between gap-1">
          <span className={`min-w-0 [overflow-wrap:anywhere] ${THUMB_TITLE_CLASS}`}>{stationName(row)}</span>
          <Icon name={unifiedStationIcon(row)} className="h-3.5 w-3.5 shrink-0 text-ink-3" strokeWidth={2} />
        </span>
        <span className={`block leading-tight ${faded}`}>
          <span className="text-lg font-bold tabular-nums text-ink">{view.value}</span>
          {view.label || view.wind ? (
            <span className="ml-1.5 text-tag text-ink-2">{view.wind ?? view.label?.toLowerCase()}</span>
          ) : null}
        </span>
        {view.snowDepth ? (
          <span className={`block text-tag leading-tight text-ink-2 ${faded}`}>{view.snowDepth} snow</span>
        ) : null}
      </a>
    );
  }
  return (
    <a href={stationHref(row)} className={`${THUMB_CARD_CLASS} px-2 py-1.5`}>
      <span className="flex items-start justify-between gap-1">
        <span className={`min-w-0 [overflow-wrap:anywhere] ${THUMB_TITLE_CLASS}`}>{stationName(row)}</span>
        <Icon name={unifiedStationIcon(row)} className="h-3.5 w-3.5 shrink-0 text-ink-3" strokeWidth={2} />
      </span>
      <span className="mt-0.5 block text-tag leading-tight text-ink-2">
        {where}
      </span>
      <span className={`mt-1.5 block leading-tight ${faded}`}>
        <span className="text-lg font-bold tabular-nums text-ink">{view.value}</span>
        {view.label || view.wind ? <span className="ml-1.5 text-tag text-ink-2">{view.wind ?? view.label?.toLowerCase()}</span> : null}
      </span>
      {view.snowDepth ? (
        <span className={`mt-0.5 block leading-tight ${faded}`}>
          <span className="text-lg font-bold tabular-nums text-ink">{view.snowDepth}</span>
          <span className="ml-1.5 text-tag text-ink-2">snow depth</span>
        </span>
      ) : null}
      {view.otherDepth ? (
        <span className="mt-0.5 block leading-tight">
          <span className="text-lg font-bold tabular-nums text-ink">{view.otherDepth.value}</span>
          <span className="ml-1.5 text-tag text-ink-2">
            snow depth, NOHRSC, <LiveAge observedAt={view.otherDepth.observedAt} />
          </span>
        </span>
      ) : null}
      {view.metrics.map((m) => (
        <span key={m.label} className={`mt-0.5 flex justify-between gap-2 text-tag leading-tight text-ink-2 ${faded}`}>
          <span>{m.label}</span>
          <span className="shrink-0 font-bold tabular-nums text-ink">{m.value}</span>
        </span>
      ))}
      <span className="mt-auto block pt-1.5 text-tag leading-tight text-ink-2">
        <span className={`mr-1 inline-block h-1.5 w-1.5 rounded-full ${freshnessDot(view)}`} aria-hidden="true" />
        {view.notCurrent ? 'Not live · ' : view.stale ? 'Late · ' : ''}
        {view.observedAt || view.ageMinutes !== null ? <LiveAge observedAt={view.observedAt} ageMinutes={view.ageMinutes} /> : 'time unknown'}
        {` · ${view.source}`}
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
