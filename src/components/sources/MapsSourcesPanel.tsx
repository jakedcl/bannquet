import Link from 'next/link';
import { Card } from '@/components/hub/Card';
import {
  BACKCOUNTRY_DATA_ATTRIBUTION,
  BASEMAP_ATTRIBUTION,
  OPENFREEMAP_ATTRIBUTION,
  TERRAIN_ATTRIBUTION,
} from '@/lib/maps/map';
import { DEPTH_ATTRIBUTION_LINE } from '@/lib/maps/map-depth';
import { FISHING_STATE_ATTRIBUTION } from '@/lib/fishing/fishing-gis-types';

/** Credits for the map tiles and backcountry layers. These are the same lines shown on the maps. */
export function MapsSourcesPanel() {
  const fishingStates = Object.values(FISHING_STATE_ATTRIBUTION);
  return (
    <>
      <Card>
        <p className="text-sm">
          Map credits also appear in the corner of each map. Weather layers are listed on the Weather tab and fishing
          layers on the Fishing tab. The Community map shows only what members post.
        </p>
      </Card>
      <Card title="Basemaps">
        <ul className="list-inside list-disc space-y-2 text-sm">
          <li><span className="font-bold">Topo:</span> {BASEMAP_ATTRIBUTION.topo}</li>
          <li><span className="font-bold">Satellite:</span> {BASEMAP_ATTRIBUTION.satellite}</li>
          <li><span className="font-bold">Hybrid:</span> {BASEMAP_ATTRIBUTION.hybrid}</li>
          <li><span className="font-bold">Streets, labels and trails:</span> {OPENFREEMAP_ATTRIBUTION}</li>
          <li><span className="font-bold">3D terrain and contours:</span> {TERRAIN_ATTRIBUTION}</li>
        </ul>
      </Card>
      <Card title="Weather map background pictures">
        <ul className="list-inside list-disc space-y-2 text-sm">
          <li><span className="font-bold">Radar:</span> NOAA / National Weather Service base reflectivity mosaic, from NOAA nowCOAST.</li>
          <li><span className="font-bold">Satellite:</span> NOAA GOES-East GeoColor, served by NASA GIBS (Global Imagery Browse Services).</li>
          <li><span className="font-bold">Infrared satellite:</span> NOAA GOES-East Clean Infrared (band 13), served by NASA GIBS.</li>
          <li><span className="font-bold">Rain, last 24 hours:</span> observed precipitation from the NWS River Forecast Centers (QPE), from NOAA mapservices.</li>
          <li><span className="font-bold">Snow on the ground:</span> NOAA National Operational Hydrologic Remote Sensing Center (NOHRSC) snow depth analysis, from NOAA mapservices.</li>
          <li><span className="font-bold">Satellite, air masses:</span> NOAA GOES-East Air Mass RGB, served by NASA GIBS. Colours show dry, moist and tropical air.</li>
          <li><span className="font-bold">Snow and ice cover:</span> Interactive Multisensor Snow and Ice Mapping System (IMS) 1 km analysis from the U.S. National Ice Center, from NOAA mapservices. Updated daily.</li>
          <li><span className="font-bold">Forecast temperature, 3 and 24 hours ahead:</span> NWS National Digital Forecast Database (NDFD) temperature grids for the newest forecast run, from NOAA mapservices. This is a Forecast; Bannquet does not calculate it.</li>
          <li><span className="font-bold">Smoke, ozone and fine particles (PM2.5), model forecast:</span> NOAA / NWS National Air Quality Forecast Capability guidance (NDGD surface smoke and hourly average ozone), from NOAA mapservices. These are computer model forecasts for the current hour, not measurements.</li>
          <li><span className="font-bold">Lightning:</span> lightning strike density from NOAA / NWS nowCOAST.</li>
        </ul>
        <p className="mt-2 text-sm">
          Chance of snow and river forecast snow maps are published only as flat images, so they stay on the{' '}
          <Link href="/weather/radar" className="font-bold underline">Radar page</Link>.
        </p>
      </Card>
      <Card title="Backcountry layers">
        <p className="text-sm">{BACKCOUNTRY_DATA_ATTRIBUTION}.</p>
      </Card>
      <Card title="Fishing layers">
        <p className="text-sm">
          State and federal data on the fishing map: {fishingStates.join(', ')}. {DEPTH_ATTRIBUTION_LINE.replaceAll('..', '.')}. The full
          list for fishing is on the{' '}
          <Link href="/sources?tab=fishing" className="font-bold underline">Fishing tab</Link>.
        </p>
      </Card>
    </>
  );
}
