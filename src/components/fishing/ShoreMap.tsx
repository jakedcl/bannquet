'use client';

import { EmbeddedMapShell } from '@/components/map/EmbeddedMapShell';
import { WATER_PIN_COLOR } from '@/lib/fishing/water-places';
import { mountScenePointLayer } from '@/lib/maps/map-scene/embed';

export default function ShoreMap({ lat, lon, name }: { lat: number; lon: number; name: string }) {
  return (
    <EmbeddedMapShell
      className="h-64 w-full md:h-80"
      center={{ lng: lon, lat }}
      zoom={13}
      onMapLoad={(map) => {
        mountScenePointLayer(map, 'shore-spot', 'shore-spot-dot', lon, lat, WATER_PIN_COLOR.Lake, name);
      }}
    />
  );
}