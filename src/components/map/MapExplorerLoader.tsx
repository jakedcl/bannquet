'use client';

import { useEffect, useState } from 'react';
import type { FishingMapPlace } from '@/lib/fishing/map-places';
import type { ParkingArea } from '@/lib/fishing/pfr';
import type { Selection } from '@/lib/maps/map-explore';
import type { MapFeatureCollection } from '@/lib/posts';
import type { BasemapId } from '@/lib/maps/map';
import type { MapView } from '@/lib/maps/map-view';
import type { MapExplorerProfile } from '@/lib/maps/map-types';
import { MapExplorer } from './MapExplorer';

const EMPTY: MapFeatureCollection = { type: 'FeatureCollection', features: [] };

type Payload = {
  points: MapFeatureCollection;
  lines: MapFeatureCollection;
  fishingPlaces: FishingMapPlace[];
  fishingParking: ParkingArea[];
};

export function MapExplorerLoader({
  initialSelection,
  initialBasemap = null,
  initialView = null,
  mapProfile = 'community',
}: {
  initialSelection: Selection | null;
  initialBasemap?: BasemapId | null;
  initialView?: MapView | null;
  mapProfile?: MapExplorerProfile;
}) {
  const [payload, setPayload] = useState<Payload | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void fetch('/api/map/community', { credentials: 'same-origin' })
      .then((response) => {
        if (!response.ok) throw new Error(String(response.status));
        return response.json() as Promise<Payload>;
      })
      .then((data) => {
        if (!cancelled) setPayload(data);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-6 text-center">
        <p className="text-meta font-bold text-ink">Map data unavailable</p>
        <p className="mt-2 max-w-md text-meta text-ink-2">Could not load routes, photos, and pins. Try again in a moment.</p>
      </div>
    );
  }

  if (!payload) {
    return <div className="h-full w-full animate-pulse bg-surface-gray" aria-busy="true" aria-label="Loading map data" />;
  }

  return (
    <MapExplorer
      points={payload.points}
      lines={payload.lines}
      initialSelection={initialSelection}
      initialBasemap={initialBasemap}
      initialView={initialView}
      mapProfile={mapProfile}
      fishingPlaces={payload.fishingPlaces}
      fishingParking={payload.fishingParking}
    />
  );
}
