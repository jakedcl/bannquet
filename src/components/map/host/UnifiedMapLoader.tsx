'use client';

import { useEffect, useState } from 'react';
import type { MapBaseMode } from '@/lib/maps/map-base-mode';
import type { MapView } from '@/lib/maps/map-view';
import type { Selection } from '@/lib/maps/map-explore';
import type { MapFeatureCollection } from '@/lib/posts';
import type { MapObject } from '@/lib/maps/objects/types';
import type { WeatherMapInventoryRow } from '@/lib/maps/objects/weather-map-inventory';
import { UnifiedMapScreen } from './UnifiedMapScreen';

type CommunityPayload = { points: MapFeatureCollection; lines: MapFeatureCollection };

/** Loads community map data and static weather inventory, then mounts the unified map screen. */
export function UnifiedMapLoader({
  staticWeatherObjects,
  unmappedWeatherRows,
  initialSelection,
  initialBasemap = null,
  initialView = null,
}: {
  staticWeatherObjects: MapObject[];
  unmappedWeatherRows: WeatherMapInventoryRow[];
  initialSelection: Selection | null;
  initialBasemap?: MapBaseMode | null;
  initialView?: MapView | null;
}) {
  const [community, setCommunity] = useState<CommunityPayload | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void fetch('/api/map/community?profile=community', { credentials: 'same-origin' })
      .then((response) => {
        if (!response.ok) throw new Error(String(response.status));
        return response.json() as Promise<CommunityPayload>;
      })
      .then((data) => {
        if (!cancelled) setCommunity(data);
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
        <p className="mt-2 max-w-md text-meta text-ink-2">Could not load crew routes, photos, and pins. Try again in a moment.</p>
      </div>
    );
  }
  if (!community) {
    return <div className="h-full w-full animate-pulse bg-surface-gray" aria-busy="true" aria-label="Loading map data" />;
  }

  return (
    <UnifiedMapScreen
      staticWeatherObjects={staticWeatherObjects}
      unmappedWeatherRows={unmappedWeatherRows}
      communityPoints={community.points}
      communityLines={community.lines}
      initialSelection={initialSelection}
      initialBasemap={initialBasemap}
      initialView={initialView}
    />
  );
}