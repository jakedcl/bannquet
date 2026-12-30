import { headlineWindowMinutes } from './freshness-cutoffs';
import { milesBetween } from './geo-miles';
import { RULES } from './place-stations-layout';
import type { MountainPlace } from './places';
import type { PlaceWebcamLive } from './read-place-live';
import type { UnifiedPlaceStation } from './place-unified-stations';
import { stationCardView } from './station-card';
import { splitWebcamsByPicture } from './webcam-preview';

// Prefer views of the mountain itself over nearby highway cameras. An explicit
// place match matters even when the camera looks across a valley at the summit.
export function featuredWebcam(place: MountainPlace, webcams: PlaceWebcamLive[]) {
  const { cards } = splitWebcamsByPicture(webcams);
  let best: PlaceWebcamLive | null = null;
  let bestScore = -Infinity;
  for (const row of cards) {
    const { webcam, availability, media } = row;
    if (availability?.state === 'down' || webcam.presentation === 'link') continue;
    if (media && media.status !== 'ok') continue;
    const miles = webcam.lat != null && webcam.lon != null
      ? milesBetween(place.lat, place.lng, webcam.lat, webcam.lon) : null;
    const scenic = /summit|panorama|ridgeline|observatory|mountain view|peak|timelapse/i.test(webcam.name);
    const verified = availability?.state === 'up' || media?.status === 'ok';
    const score =
      (webcam.placeIds.includes(place.id) ? 30 : 0) +
      (verified ? 18 : 0) +
      (scenic ? 14 : 0) +
      (webcam.presentation === 'embed-mp4' || webcam.presentation === 'embed-iframe' ? 6 : 0) +
      (miles == null ? 0 : Math.max(0, 12 - miles)) +
      (place.elevationFt != null && webcam.elevationFt != null && Math.abs(place.elevationFt - webcam.elevationFt) <= 500 ? 8 : 0);
    if (score > bestScore) {
      best = row;
      bestScore = score;
    }
  }
  return best;
}

// Keep the physical station and its distance on the card. Daily observers,
// saved readings and stale instruments stay in the complete list below.
export function featuredStation(rows: UnifiedPlaceStation[]) {
  let best: { row: UnifiedPlaceStation; view: NonNullable<ReturnType<typeof stationCardView>> } | null = null;
  let bestScore = -Infinity;
  for (const row of rows) {
    const { link, reading } = row;
    if (!link || row.isObserver || !reading?.observedAt || reading.fromStore || reading.stale) continue;
    const windowMinutes = headlineWindowMinutes(reading.source ?? link.station.source);
    if (!windowMinutes || reading.ageMinutes == null || reading.ageMinutes > windowMinutes) continue;
    const view = stationCardView(row);
    if (!view || view.stale || view.notCurrent) continue;
    const measurements = [reading.temperature, reading.windSpeed, reading.windGust, reading.windChill, reading.snowDepthIn]
      .filter((value) => value != null).length;
    const score =
      (link.atPlace ? 60 : 0) + measurements * 3 + Math.min(view.metrics.length, 4) -
      link.distanceMi - Math.min(Math.abs(link.stationLowerByFt ?? 1500) / 250, 20) -
      (reading.ageMinutes / windowMinutes) * 5;
    if (score > bestScore) {
      best = { row, view };
      bestScore = score;
    }
  }
  if (best) return best;

  // When weather stations are quiet, a nearby instrument can still report
  // snow. Keep its own label, timestamp and source, even on a merged row.
  const snowRows = rows.filter(({ snow }) =>
    snow?.kind === 'measured' && !snow.stale && snow.observedAt && snow.fields.length &&
    snow.distanceMi <= RULES.nearestMaxMiles,
  ).sort((a, b) => a.snow!.distanceMi - b.snow!.distanceMi);
  const nearest = snowRows[0];
  if (!nearest) return null;
  const row = { ...nearest, reading: undefined };
  const view = stationCardView(row);
  return view ? { row, view } : null;
}
