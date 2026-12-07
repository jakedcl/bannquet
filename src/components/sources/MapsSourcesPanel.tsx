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
