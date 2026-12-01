'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Map as MlMap } from 'maplibre-gl';
import GroupMap from '@/components/map/GroupMap';
import { ReplayControls } from '@/components/routes/ReplayControls';
import { routeReplayActivity } from '@/lib/route-replay/activity';
import { createRouteReplay } from '@/lib/route-replay/route-replay-map';
import { ReplayController } from '@/lib/route-replay/replay-controller';
import { routeReplayTrack } from '@/lib/route-replay/replay-track';
import type { MapFeatureCollection } from '@/lib/posts';

type Props = {
  points: MapFeatureCollection;
  lines: MapFeatureCollection;
  focus: { lng: number; lat: number; zoom?: number };
  replayCoords: [number, number][];
  activity: string;
  routeColor: string;
};

export function RouteDetailMap({ points, lines, focus, replayCoords, activity, routeColor }: Props) {
  const mapRef = useRef<MlMap | null>(null);
  const terrainRef = useRef(false);
  const [terrain3d, setTerrain3d] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const replay = useMemo(() => new ReplayController(), []);
  const replayHandle = useRef<ReturnType<typeof createRouteReplay> | null>(null);
  const canReplay = replayCoords.length >= 2;

  useEffect(() => {
    const mapped = routeReplayActivity(activity);
    replay.load(routeReplayTrack(replayCoords, mapped));
    return () => {
      replay.load(null);
    };
  }, [activity, replay, replayCoords]);

  useEffect(() => {
    return () => replay.dispose();
  }, [replay]);

  useEffect(() => {
    terrainRef.current = terrain3d;
  }, [terrain3d]);

  const bindMap = useCallback((map: MlMap | null) => {
    mapRef.current = map;
    setMapReady(Boolean(map));
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !canReplay || !mapReady) {
      replayHandle.current?.dispose();
      replayHandle.current = null;
      return;
    }
    replayHandle.current?.dispose();
    replayHandle.current = createRouteReplay(map, {
      isThreeD: () => terrainRef.current,
      replay,
      routeColor,
      syncBrowseMode: () => {
        const active = mapRef.current;
        if (!active) return;
        if (terrainRef.current) {
          active.easeTo({ pitch: 62, duration: 500 });
          return;
        }
        active.easeTo({ pitch: 0, bearing: 0, duration: 400 });
      },
    });
    return () => {
      replayHandle.current?.dispose();
      replayHandle.current = null;
    };
  }, [canReplay, mapReady, replay, replayCoords, routeColor]);

  return (
    <div className="flex h-full min-h-[420px] flex-col overflow-hidden bg-white panel">
      <div className="relative min-h-0 flex-1">
        <GroupMap
          points={points}
          lines={lines}
          focus={focus}
          terrain3d={terrain3d}
          onTerrain3dChange={setTerrain3d}
          onMap={bindMap}
          className="absolute inset-0"
        />
      </div>
      {canReplay ? (
        <ReplayControls
          replay={replay}
          onPlay={() => replay.play()}
          onStop={() => replay.hide()}
        />
      ) : null}
    </div>
  );
}