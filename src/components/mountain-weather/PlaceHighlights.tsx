import type { MountainPlace } from '@/lib/mountain-weather/places';
import type { PlaceLiveSectionData } from '@/lib/mountain-weather/read-place-live-section';
import { buildUnifiedPlaceStations } from '@/lib/mountain-weather/place-unified-stations';
import { featuredStation, featuredWebcam } from '@/lib/mountain-weather/place-highlights';
import { placeRadarSnowStripTiles } from '@/lib/mountain-weather/place-radar-snow-strip-tiles';
import { FeaturedRadar } from './PlaceRadarSnowMapsStrip';
import { StationCard } from './LiveStationsSection';
import { WebcamCard } from './smart-card/PlaceWebcamsGrid';

export function PlaceHighlights({ bundle, place }: { bundle: PlaceLiveSectionData; place: MountainPlace }) {
  const { live, mapsData, snowGroundRows } = bundle;
  const radar = mapsData ? placeRadarSnowStripTiles(mapsData, place).find((tile) => tile.kind === 'radar-loop') : null;
  const webcam = live && featuredWebcam(place, live.webcams);
  const station = live && featuredStation(buildUnifiedPlaceStations(live, snowGroundRows));
  const count = [radar, webcam, station].filter(Boolean).length;
  if (!count) return null;
  const columns = count === 3 ? 'grid-cols-2 sm:grid-cols-3' : count === 2 ? 'grid-cols-2 max-w-lg' : 'grid-cols-1 max-w-xs';

  return (
    <aside
      aria-label="Local conditions"
      className={`place-highlights order-1 grid w-full min-w-0 gap-2 px-3 pb-3 sm:px-4 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center lg:justify-self-end lg:pl-0 ${columns}`}
    >
      {radar || webcam ? (
        <div className="place-featured-media sm:contents">
          {radar ? <FeaturedRadar tile={radar} /> : null}
          {webcam ? <WebcamCard row={webcam} featured /> : null}
        </div>
      ) : null}
      {station ? (
        <div className="col-span-full min-w-0 sm:col-span-1">
          <StationCard row={station.row} view={station.view} place={place} featured />
        </div>
      ) : null}
    </aside>
  );
}
