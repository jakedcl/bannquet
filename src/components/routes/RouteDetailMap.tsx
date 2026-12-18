'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Map as MlMap } from 'maplibre-gl';

const GroupMap = dynamic(() => import('@/components/map/GroupMap'), { ssr: false });
import { ReplayControls } from '@/components/routes/ReplayControls';
import { routeReplayActivity } from '@/lib/route-replay/activity';
import { enableReplayThreeD } from '@/lib/route-replay/replay-three-d';
import { bindRouteMapReplay } from '@/components/map/routeMapReplay';
import { MapClientBoundary } from '@/components/map/MapClientBoundary';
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
  const replayHandle = useRef<ReturnType<typeof bindRouteMapReplay> | null>(null);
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

  const startReplay = useCallback(() => {
    enableReplayThreeD(setTerrain3d, terrainRef);
    replay.play();
  }, [replay]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !canReplay || !mapReady) {
      replayHandle.current?.dispose();
      replayHandle.current = null;
      return;
    }
    replayHandle.current?.dispose();
    replayHandle.current = bindRouteMapReplay({
      map,
      mapReady: true,
      replay,
      routeColor,
      threeDRef: terrainRef,
      enabled: true,
    });
    return () => {
      replayHandle.current?.dispose();
      replayHandle.current = null;
    };
  }, [canReplay, mapReady, replay, replayCoords, routeColor]);

  return (
    <div className="flex h-full min-h-[420px] flex-col overflow-hidden bg-white panel">
      <div className="relative min-h-0 flex-1">
        <MapClientBoundary label="Route map">
          <GroupMap
            points={points}
            lines={lines}
            focus={focus}
            terrain3d={terrain3d}
            onTerrain3dChange={setTerrain3d}
            onMap={bindMap}
            className="absolute inset-0"
          />
        </MapClientBoundary>
      </div>
      {canReplay ? (
        <ReplayControls
          replay={replay}
          onPlay={startReplay}
          onStop={() => replay.hide()}
        />
      ) : null}
    </div>
  );
}