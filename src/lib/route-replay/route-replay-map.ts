import type { GeoJSONSource, Map as MapLibreMap } from 'maplibre-gl';
import { CameraFollower, easeToward, type CameraPose } from './camera-follow';
import type { ReplayController, ReplayFrame } from './replay-controller';
import { courseAt, distanceMeters, type ReplayTrack } from './replay-track';
import { LowPass } from './smooth';
import { browsePoseAfterExit } from './exit-browse';
import { followView } from './follow-view';

const TRAIL_SOURCE = 'route-replay-trail';
const TRAIL_LAYER = 'route-replay-trail';
const MARKER_SOURCE = 'route-replay-marker';
const MARKER_LAYER = 'route-replay-marker';
const RETURN_DURATION_MS = 2400;
const NEON_FADE_SECONDS = 1.8;
const MARKER_FADE_DELAY_SECONDS = 0.5;
const MARKER_FADE_SECONDS = 1.2;
const INTRO_WAIT_MS = 4000;
const CAMERA_CLEARANCE_METERS = 30;

export type RouteReplayDeps = {
  isThreeD: () => boolean;
  replay: ReplayController;
  syncBrowseMode: () => void;
  routeColor: string;
};

export type RouteReplayHandle = {
  dispose: () => void;
};

function hexToRgb(hex: string): [number, number, number] {
  const value = Number.parseInt(hex.replace('#', ''), 16);
  if (!Number.isFinite(value)) return [26, 23, 20];
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

export function createRouteReplay(map: MapLibreMap, deps: RouteReplayDeps): RouteReplayHandle {
  const { replay } = deps;
  let disposed = false;
  const groundSmooth = new LowPass(0.45);
  let visualTs = 0;
  let lastReplayT = -1;
  let cameraBearing = 0;
  let neon = 0;
  let markerOpacity = 0;
  let endFade: { startedAt: number } | null = null;
  let fadeRaf: number | null = null;
  let trailTrack: ReplayTrack | null = null;
  let lastTrail = { progress: -1, neon: -1 };
  const trailRgb = hexToRgb(deps.routeColor);
  const trailColor = (alpha: number) => `rgba(${trailRgb[0]},${trailRgb[1]},${trailRgb[2]},${alpha.toFixed(3)})`;

  const follower = new CameraFollower();
  let following = false;
  let clampedOff = false;
  let followRaf: number | null = null;
  let followTs = 0;
  let introActive = false;
  let introPending = false;
  let wasPlaying = false;
  let returnPoint: { pose: CameraPose; threeD: boolean } | null = null;
  let returned = false;

  const groundAt = (lng: number, lat: number) => map.queryTerrainElevation([lng, lat]) ?? 0;

  const ensureMarkerLayer = () => {
    if (!map.getSource(MARKER_SOURCE)) {
      map.addSource(MARKER_SOURCE, {
        type: 'geojson',
        data: { type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [0, 0] } },
      });
      map.addLayer({
        id: MARKER_LAYER,
        type: 'circle',
        source: MARKER_SOURCE,
        paint: {
          'circle-radius': 9,
          'circle-color': deps.routeColor,
          'circle-stroke-width': 3,
          'circle-stroke-color': '#f4f1ea',
          'circle-opacity': ['get', 'opacity'],
        },
      });
    }
  };

  const updateMarker = (frame: ReplayFrame | null, opacity: number) => {
    ensureMarkerLayer();
    const source = map.getSource(MARKER_SOURCE) as GeoJSONSource | undefined;
    if (!source || !frame || opacity < 0.01) {
      if (map.getLayer(MARKER_LAYER)) map.setLayoutProperty(MARKER_LAYER, 'visibility', 'none');
      return;
    }
    map.setLayoutProperty(MARKER_LAYER, 'visibility', 'visible');
    source.setData({
      type: 'Feature',
      properties: { opacity },
      geometry: { type: 'Point', coordinates: [frame.lng, frame.lat] },
    });
  };

  function removeRouteTrail() {
    if (map.getLayer(TRAIL_LAYER)) map.removeLayer(TRAIL_LAYER);
    if (map.getSource(TRAIL_SOURCE)) map.removeSource(TRAIL_SOURCE);
    trailTrack = null;
    lastTrail = { progress: -1, neon: -1 };
  }

  function updateRouteTrail(frame: ReplayFrame, progress: number, glow: number) {
    const track = replay.getTrack();
    if (!track || glow < 0.01 || progress < 0.0005) {
      if (map.getLayer(TRAIL_LAYER) && map.getLayoutProperty(TRAIL_LAYER, 'visibility') !== 'none') {
        map.setLayoutProperty(TRAIL_LAYER, 'visibility', 'none');
      }
      return;
    }
    if (trailTrack !== track) {
      removeRouteTrail();
      map.addSource(TRAIL_SOURCE, {
        type: 'geojson',
        lineMetrics: true,
        data: {
          type: 'Feature',
          properties: {},
          geometry: { type: 'LineString', coordinates: track.points.map((p) => [p.lng, p.lat]) },
        },
      });
      map.addLayer(
        {
          id: TRAIL_LAYER,
          type: 'line',
          source: TRAIL_SOURCE,
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-width': 5,
            'line-gradient': ['interpolate', ['linear'], ['line-progress'], 0, trailColor(0), 1, trailColor(0)],
          },
        },
        MARKER_LAYER,
      );
      trailTrack = track;
    }
    if (map.getLayoutProperty(TRAIL_LAYER, 'visibility') === 'none') {
      map.setLayoutProperty(TRAIL_LAYER, 'visibility', 'visible');
    }
    if (Math.abs(progress - lastTrail.progress) < 0.0015 && Math.abs(glow - lastTrail.neon) < 0.02) return;
    lastTrail = { progress, neon: glow };
    const on = trailColor(glow);
    const off = trailColor(0);
    map.setPaintProperty(
      TRAIL_LAYER,
      'line-gradient',
      progress >= 0.999
        ? ['interpolate', ['linear'], ['line-progress'], 0, on, 1, on]
        : ['interpolate', ['linear'], ['line-progress'], 0, on, progress, on, Math.min(1, progress + 0.0008), off, 1, off],
    );
  }

  const currentPose = (): CameraPose => {
    const c = map.getCenter();
    return {
      lng: c.lng,
      lat: c.lat,
      elevation: map.getCenterElevation(),
      bearing: map.getBearing(),
      pitch: map.getPitch(),
      zoom: map.getZoom(),
    };
  };

  function cameraLift(pose: CameraPose): number {
    const latitude = (pose.lat * Math.PI) / 180;
    const metersPerPixel = (78271.517 * Math.cos(latitude)) / 2 ** pose.zoom;
    const distance = 1.5 * map.getContainer().clientHeight * metersPerPixel;
    const tilt = (pose.pitch * Math.PI) / 180;
    const back = distance * Math.sin(tilt);
    const rise = distance * Math.cos(tilt);
    const away = ((pose.bearing + 180) * Math.PI) / 180;
    const metersPerDegree = 111_320;
    let lift = 0;
    for (const fraction of [0, 1 / 3, 2 / 3, 1]) {
      const lat = pose.lat + (back * fraction * Math.cos(away)) / metersPerDegree;
      const lng = pose.lng + (back * fraction * Math.sin(away)) / (metersPerDegree * Math.cos(latitude));
      const ground = map.queryTerrainElevation([lng, lat]) ?? 0;
      const clearance = fraction === 0 ? 8 : CAMERA_CLEARANCE_METERS;
      lift = Math.max(lift, ground + clearance - (pose.elevation + rise * fraction));
    }
    return lift;
  }

  function targetPose(frame: ReplayFrame): CameraPose {
    const ground = groundSmooth.next(groundAt(frame.lng, frame.lat), 1 / 60);
    const view = followView(frame.speed, deps.isThreeD());
    const track = replay.getTrack();
    if (track) {
      cameraBearing = courseAt(track, frame.t);
    } else {
      cameraBearing = frame.course;
    }
    const flat = !deps.isThreeD();
    const pose: CameraPose = {
      lng: frame.lng,
      lat: frame.lat,
      elevation: ground,
      bearing: cameraBearing,
      pitch: view.pitch,
      zoom: view.zoom,
    };
    if (flat) return pose;
    return { ...pose, elevation: pose.elevation + cameraLift(pose) };
  }

  function stepFollow(now: number): CameraPose | null {
    const frame = replay.getFrame();
    if (!following || !frame || disposed) return null;
    const dt = followTs ? Math.min(0.25, (now - followTs) / 1000) : 1 / 60;
    followTs = now;
    const target = targetPose(frame);
    const stepped = follower.step(dt, target);
    if (frame.playing) {
      stepped.lng = target.lng;
      stepped.lat = target.lat;
    }
    const lift = cameraLift(stepped);
    let pose = lift > 0 ? { ...stepped, elevation: stepped.elevation + lift } : stepped;
    if (frame.playing) pose = { ...pose, lng: target.lng, lat: target.lat };
    follower.pose = pose;
    map.jumpTo({
      center: [pose.lng, pose.lat],
      elevation: pose.elevation,
      bearing: pose.bearing,
      pitch: pose.pitch,
      zoom: pose.zoom,
    });
    return target;
  }

  function followLoop(now: number) {
    followRaf = null;
    if (!following || replay.getState().playing) return;
    const target = stepFollow(now);
    if (target && !follower.isSettled(target)) followRaf = requestAnimationFrame(followLoop);
  }

  function startFollow() {
    if (following) return;
    following = true;
    follower.reset(currentPose());
    if (!clampedOff && deps.isThreeD()) {
      map.setCenterClampedToGround(false);
      clampedOff = true;
    }
    followTs = 0;
    if (!replay.getState().playing) followRaf = requestAnimationFrame(followLoop);
  }

  function stopFollow(restoreClamp = true) {
    following = false;
    if (followRaf !== null) cancelAnimationFrame(followRaf);
    followRaf = null;
    if (restoreClamp && clampedOff) {
      map.setCenterClampedToGround(true);
      clampedOff = false;
    }
  }

  function flyToPose(pose: CameraPose, durationMs: number, exactHeight: boolean, done: () => void) {
    if (exactHeight && !clampedOff) {
      map.setCenterClampedToGround(false);
      clampedOff = true;
    }
    map.once('moveend', done);
    map.flyTo({
      center: [pose.lng, pose.lat],
      ...(exactHeight ? { elevation: pose.elevation } : {}),
      bearing: pose.bearing,
      pitch: pose.pitch,
      zoom: pose.zoom,
      duration: durationMs,
      curve: 1.25,
      essential: true,
    });
  }

  const needsIntro = (target: CameraPose) => {
    const c = map.getCenter();
    return (
      Math.abs(map.getZoom() - target.zoom) > 1.2 ||
      distanceMeters(c.lng, c.lat, target.lng, target.lat) > 400 ||
      Math.abs(map.getPitch() - target.pitch) > 15
    );
  };

  function startIntro(target: CameraPose) {
    const c = map.getCenter();
    const km = distanceMeters(c.lng, c.lat, target.lng, target.lat) / 1000;
    const ms = Math.min(3400, Math.max(1900, 1500 + Math.abs(map.getZoom() - target.zoom) * 180 + Math.min(km, 20) * 25));
    introActive = true;
    replay.hold(ms + 200);
    flyToPose(target, ms, false, () => {
      introActive = false;
      const state = replay.getState();
      if (state.visible && state.following && !state.reducedMotion && !returned) startFollow();
    });
  }

  function cancelIntro() {
    if (!introActive) return;
    introActive = false;
    replay.hold(0);
    map.stop();
  }

  const afterExitBrowse = () => {
    if (clampedOff) {
      map.setCenterClampedToGround(true);
      clampedOff = false;
    }
    deps.syncBrowseMode();
  };

  function leaveReplay() {
    cancelIntro();
    const point = returnPoint;
    returnPoint = null;
    if (!point || disposed) {
      stopFollow();
      deps.syncBrowseMode();
      return;
    }
    returned = true;
    const state = replay.getState();
    const glideBack = state.following && !state.reducedMotion;
    stopFollow(!glideBack);
    const target = browsePoseAfterExit(point.pose, deps.isThreeD());
    if (!glideBack) {
      afterExitBrowse();
      return;
    }
    flyToPose(target, RETURN_DURATION_MS, true, afterExitBrowse);
  }

  function returnToStart() {
    const point = returnPoint;
    returnPoint = null;
    if (!point || disposed) return;
    returned = true;
    const state = replay.getState();
    if (!state.following && !state.reducedMotion) {
      deps.syncBrowseMode();
      return;
    }
    if (state.reducedMotion || !following) {
      deps.syncBrowseMode();
      return;
    }
    stopFollow(false);
    const target = browsePoseAfterExit(point.pose, deps.isThreeD());
    flyToPose(target, RETURN_DURATION_MS, true, afterExitBrowse);
  }

  function evaluateFollow() {
    const state = replay.getState();
    const frame = replay.getFrame();
    const should = Boolean(frame) && state.visible && state.following && !state.reducedMotion && !returned;
    if (!should) {
      cancelIntro();
      if (!state.visible || !state.following || state.reducedMotion) introPending = false;
      if (following) stopFollow();
      return;
    }
    if (introActive) return;
    if (introPending && frame) {
      introPending = false;
      const target = targetPose(frame);
      if (needsIntro(target)) {
        startIntro(target);
        return;
      }
      replay.hold(0);
    }
    if (!following) startFollow();
    else if (followRaf === null && !state.playing) followRaf = requestAnimationFrame(followLoop);
  }

  const smooth01 = (x: number) => {
    const t = Math.min(1, Math.max(0, x));
    return t * t * (3 - 2 * t);
  };

  function startEndFade() {
    endFade = { startedAt: performance.now() };
    if (fadeRaf !== null) return;
    const step = () => {
      fadeRaf = null;
      if (!endFade || disposed) return;
      const seconds = (performance.now() - endFade.startedAt) / 1000;
      neon = 1 - smooth01(seconds / NEON_FADE_SECONDS);
      markerOpacity = 1 - smooth01((seconds - MARKER_FADE_DELAY_SECONDS) / MARKER_FADE_SECONDS);
      applyVisuals(replay.getFrame());
      if (seconds < Math.max(NEON_FADE_SECONDS, MARKER_FADE_DELAY_SECONDS + MARKER_FADE_SECONDS) + 0.05) {
        fadeRaf = requestAnimationFrame(step);
      }
    };
    fadeRaf = requestAnimationFrame(step);
  }

  function applyVisuals(frame: ReplayFrame | null) {
    if (!frame || !frame.visible) {
      updateMarker(null, 0);
      if (map.getLayer(TRAIL_LAYER)) map.setLayoutProperty(TRAIL_LAYER, 'visibility', 'none');
      return;
    }
    updateRouteTrail(frame, frame.distanceFraction, neon);
    updateMarker(frame, markerOpacity);
  }

  const onFrame = (frame: ReplayFrame) => {
    const now = performance.now();
    const dt = visualTs ? Math.min(0.25, (now - visualTs) / 1000) : 1 / 60;
    visualTs = now;

    if (frame.playing && !wasPlaying) {
      returned = false;
      if (!returnPoint) returnPoint = { pose: currentPose(), threeD: deps.isThreeD() };
      const state = replay.getState();
      if (state.following && !state.reducedMotion) {
        introPending = true;
        replay.hold(INTRO_WAIT_MS);
      }
    }
    wasPlaying = frame.playing;

    if (!frame.visible) {
      neon = 0;
      markerOpacity = 0;
      endFade = null;
      groundSmooth.reset();
      lastReplayT = -1;
      applyVisuals(null);
      removeRouteTrail();
      evaluateFollow();
      return;
    }

    if (lastReplayT >= 0 && Math.abs(frame.t - lastReplayT) > frame.speed * 0.5 + 1) {
      groundSmooth.reset();
    }
    lastReplayT = frame.t;

    if (endFade && frame.fraction < 0.995) endFade = null;
    if (!endFade) {
      neon = easeToward(neon, 1, dt, 0.12);
      markerOpacity = easeToward(markerOpacity, 1, dt, 0.1);
    }
    applyVisuals(frame);
    evaluateFollow();
    if (following && frame.playing && !introActive) stepFollow(now);
  };

  const unsubscribeFrames = replay.subscribeFrames(onFrame);
  const unsubscribeState = replay.subscribeState(() => {
    const state = replay.getState();
    if (!state.hasTrack) {
      neon = 0;
      markerOpacity = 0;
      endFade = null;
      lastReplayT = -1;
      groundSmooth.reset();
      applyVisuals(null);
      removeRouteTrail();
      leaveReplay();
    }
    if (!state.visible && !state.playing && !state.hasTrack) {
      returned = false;
    }
    if (!state.visible && state.hasTrack && returnPoint) {
      leaveReplay();
    }
    evaluateFollow();
  });
  const unsubscribeEnded = replay.subscribeEnded(() => {
    startEndFade();
    returnToStart();
  });

  const releaseCamera = (event: { originalEvent?: unknown }) => {
    if (!event.originalEvent) return;
    if (following || introActive) replay.releaseCamera();
  };
  map.on('dragstart', releaseCamera);
  map.on('rotatestart', releaseCamera);
  map.on('pitchstart', releaseCamera);

  return {
    dispose: () => {
      disposed = true;
      if (fadeRaf !== null) cancelAnimationFrame(fadeRaf);
      cancelIntro();
      stopFollow();
      removeRouteTrail();
      if (map.getLayer(MARKER_LAYER)) map.removeLayer(MARKER_LAYER);
      if (map.getSource(MARKER_SOURCE)) map.removeSource(MARKER_SOURCE);
      unsubscribeFrames();
      unsubscribeState();
      unsubscribeEnded();
      map.off('dragstart', releaseCamera);
      map.off('rotatestart', releaseCamera);
      map.off('pitchstart', releaseCamera);
      returnPoint = null;
    },
  };
}