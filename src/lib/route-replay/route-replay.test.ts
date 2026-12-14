import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CameraFollower,
  easeBearing,
  easeToward,
  shortestAngleDelta,
  smoothDamp,
  smoothDampAngle,
  type CameraPose,
} from './camera-follow';
import { browsePoseAfterExit } from './exit-browse';
import { followView } from './follow-view';
import { ReplayController } from './replay-controller';
import {
  bearingDegrees,
  courseAt,
  defaultReplaySpeed,
  isReplaySpeedAllowed,
  replaySpeedsFor,
  ROUTE_SPEED_MPS,
  routeReplayTrack,
  sampleReplay,
  timeAtDistance,
} from './replay-track';
import { LowPass } from './smooth';
import { routeReplayActivity } from './activity';
import { enableReplayThreeD } from './replay-three-d';

test('route replay track: steady pace by activity', () => {
  const coords: [number, number][] = [
    [-74, 40],
    [-74, 40.01],
    [-74, 40.02],
  ];
  const bike = routeReplayTrack(coords, 'bike')!;
  const hike = routeReplayTrack(coords, 'hike')!;
  assert.equal(bike.kind, 'route');
  assert.ok(Math.abs(bike.durationSeconds - bike.lengthMeters / ROUTE_SPEED_MPS.bike!) < 0.001);
  assert.ok(hike.durationSeconds > bike.durationSeconds);
  assert.ok(Math.abs(sampleReplay(bike, bike.durationSeconds / 2).lat - 40.01) < 0.0001);
});

test('route replay track: refuses empty or duplicate-only lines', () => {
  assert.equal(routeReplayTrack([[1, 1]]), null);
  assert.equal(routeReplayTrack([[1, 1], [1, 1]]), null);
  assert.equal(routeReplayTrack([[1, 1], [1, 1], [1, 1.01]])!.points.length, 2);
});

test('replay speeds: hikes vs bike', () => {
  assert.deepEqual(replaySpeedsFor('hike'), [1, 100, 500]);
  assert.deepEqual(replaySpeedsFor('bike'), [1, 32, 64]);
  assert.equal(defaultReplaySpeed(36000, 'hike'), 100);
  assert.equal(defaultReplaySpeed(36000, 'bike'), 32);
  assert.equal(defaultReplaySpeed(60, 'bike'), 1);
});

test('course and bearings', () => {
  const track = routeReplayTrack(
    [
      [-74, 40],
      [-74, 40.01],
      [-74, 40.02],
    ],
    'bike',
  )!;
  assert.ok(Math.abs(courseAt(track, track.durationSeconds / 2)) < 5);
  assert.ok(Math.abs(bearingDegrees(0, 0, 0, 1)) < 0.001);
  assert.ok(Math.abs(bearingDegrees(0, 0, 1, 0) - 90) < 0.001);
});

test('time at distance', () => {
  const track = routeReplayTrack([[-74, 40], [-74, 40.01], [-74, 40.02]], 'bike')!;
  assert.equal(timeAtDistance(track, 0), 0);
  assert.ok(Math.abs(timeAtDistance(track, track.lengthMeters) - track.durationSeconds) < 0.001);
  assert.ok(Math.abs(timeAtDistance(track, track.lengthMeters / 2) - track.durationSeconds / 2) < 0.1);
});

test('camera easing', () => {
  assert.equal(shortestAngleDelta(350, 10), 20);
  assert.equal(shortestAngleDelta(10, 350), -20);
  const step = easeBearing(350, 10, 0.1, 1);
  assert.ok(step > 350 && step < 360);
  assert.equal(easeToward(5, 9, 0, 1), 5);
  assert.equal(easeToward(5, 9, 1, 0), 9);
});

test('smoothDamp settles without overshoot', () => {
  let value = 0;
  let velocity = 0;
  const path: number[] = [];
  for (let i = 0; i < 240; i += 1) {
    [value, velocity] = smoothDamp(value, 100, velocity, 0.5, 1 / 60);
    path.push(value);
  }
  assert.ok(Math.max(...path) <= 100.0001);
  assert.ok(Math.abs(path[path.length - 1]! - 100) < 0.01);
  let angle = 350;
  let spin = 0;
  for (let i = 0; i < 20; i += 1) {
    [angle, spin] = smoothDampAngle(angle, 10, spin, 0.5, 1 / 60);
    assert.ok(angle > 345 || angle < 15);
  }
});

test('LowPass smooths and resets', () => {
  const filter = new LowPass(0.2);
  assert.equal(filter.next(100, 1 / 60), 100);
  const jittered = filter.next(104, 1 / 60);
  assert.ok(jittered > 100 && jittered < 102);
  filter.reset();
  assert.equal(filter.next(300, 1 / 60), 300);
});

test('CameraFollower glides to target', () => {
  const target: CameraPose = { lng: -74, lat: 40, elevation: 300, bearing: 10, pitch: 66, zoom: 16 };
  const start: CameraPose = { lng: -74.01, lat: 40.01, elevation: 0, bearing: 350, pitch: 0, zoom: 12 };
  const follower = new CameraFollower();
  follower.reset(start);
  assert.equal(follower.isSettled(target), false);
  let pose = start;
  for (let i = 0; i < 400; i += 1) pose = follower.step(1 / 60, target);
  assert.ok(Math.abs(pose.lng + 74) < 0.00001);
  assert.ok(follower.isSettled(target));
});

test('enableReplayThreeD sets ref before React state', () => {
  const ref = { current: false };
  let seen = false;
  enableReplayThreeD(() => {
    seen = ref.current;
  }, ref);
  assert.equal(ref.current, true);
  assert.equal(seen, true);
});

test('browsePoseAfterExit honors 3D toggle', () => {
  const pose = { lng: -74, lat: 40, elevation: 120, bearing: 45, pitch: 66, zoom: 16 };
  const flat = browsePoseAfterExit(pose, false);
  assert.equal(flat.pitch, 0);
  assert.equal(flat.bearing, 0);
  const tilted = browsePoseAfterExit(pose, true);
  assert.equal(tilted.pitch, 62);
  assert.equal(tilted.bearing, 45);
});

test('followView pulls back on fast replay', () => {
  const slow = followView(1, true);
  const mid = followView(100, true);
  const fast = followView(500, true);
  assert.ok(mid.zoom < slow.zoom);
  assert.ok(mid.pitch < slow.pitch);
  assert.ok(fast.zoom < mid.zoom);
  assert.equal(followView(64, false).pitch, 0);
});

test('ReplayController hike starts at 100x and respects speeds', () => {
  const c = new ReplayController();
  c.load(routeReplayTrack([[-74, 40], [-74, 40.01], [-74, 40.02]], 'hike')!);
  assert.deepEqual(c.getState().routeActivity, 'hike');
  assert.equal(c.getState().speed, 100);
  c.setSpeed(100);
  c.setSpeed(500);
  assert.equal(c.getState().speed, 500);
  c.setSpeed(64);
  assert.equal(c.getState().speed, 500);
});

test('ReplayController plays to the end once', () => {
  const hike = routeReplayTrack(
    Array.from({ length: 80 }, (_, i): [number, number] => [-74, 40 + i * 0.0005]),
    'hike',
  )!;
  let clock = 0;
  const queue: (() => void)[] = [];
  const c = new ReplayController({
    now: () => clock,
    raf: (cb) => {
      queue.push(cb);
      return queue.length;
    },
    caf: () => {
      queue.length = 0;
    },
  });
  let ended = 0;
  c.subscribeEnded(() => {
    ended += 1;
  });
  c.load(hike);
  c.setSpeed(500);
  c.play();
  for (let i = 0; i < 8000; i += 1) {
    clock += 100;
    const batch = queue.splice(0);
    if (batch.length === 0 && !c.getState().playing) break;
    batch.forEach((cb) => cb());
  }
  const frame = c.getFrame()!;
  assert.equal(Number.isFinite(frame.t), true);
  assert.equal(frame.fraction, 1);
  assert.equal(c.getState().playing, false);
  assert.equal(ended, 1);
});

test('ReplayController scrubbing pauses and seeks', () => {
  let clock = 0;
  const queue: (() => void)[] = [];
  const c = new ReplayController({ now: () => clock, raf: (cb) => queue.push(cb), caf: () => (queue.length = 0) });
  const track = routeReplayTrack([[-74, 40], [-74, 40.01], [-74, 40.02]], 'bike')!;
  c.load(track);
  c.play();
  clock += 500;
  queue.splice(0).forEach((cb) => cb());
  c.seekFraction(0.5);
  assert.equal(c.getState().playing, false);
  assert.equal(c.getState().visible, true);
  assert.ok(Math.abs(c.getFrame()!.fraction - 0.5) < 0.05);
});

test('runs replay as runs, with the on-foot speeds', () => {
  assert.equal(routeReplayActivity('run'), 'run');
  assert.equal(routeReplayActivity('trail_run'), 'run');
  assert.equal(routeReplayActivity('hike'), 'hike');
  assert.equal(routeReplayActivity('walk'), 'walk');
  const coords: [number, number][] = [[-74, 40], [-74, 40.01], [-74, 40.02]];
  const run = routeReplayTrack(coords, routeReplayActivity('run'))!;
  const hike = routeReplayTrack(coords, 'hike')!;
  assert.equal(run.activity, 'run');
  assert.ok(Math.abs(run.durationSeconds - hike.durationSeconds) < 0.001);
  assert.deepEqual(replaySpeedsFor('run'), [1, 100, 500]);
  assert.equal(defaultReplaySpeed(36000, 'run'), 100);
  assert.equal(isReplaySpeedAllowed(500, 'run'), true);
  assert.equal(isReplaySpeedAllowed(32, 'run'), false);
});

test('walks replay on foot, and ski and snowboard replay as snow', () => {
  assert.equal(routeReplayActivity('ski'), 'snow');
  assert.equal(routeReplayActivity('snowboard'), 'snow');
  const coords: [number, number][] = [[-74, 40], [-74, 40.01], [-74, 40.02]];
  const walk = routeReplayTrack(coords, routeReplayActivity('walk'))!;
  const hike = routeReplayTrack(coords, 'hike')!;
  assert.equal(walk.activity, 'walk');
  assert.ok(walk.durationSeconds > hike.durationSeconds);
  assert.deepEqual(replaySpeedsFor('walk'), [1, 100, 500]);
  assert.equal(defaultReplaySpeed(36000, 'walk'), 100);

  const snow = routeReplayTrack(coords, routeReplayActivity('ski'))!;
  const bike = routeReplayTrack(coords, 'bike')!;
  assert.equal(snow.activity, 'snow');
  assert.ok(snow.durationSeconds < bike.durationSeconds);
  assert.deepEqual(replaySpeedsFor('snow'), [1, 32, 64]);
  assert.equal(isReplaySpeedAllowed(100, 'snow'), false);
});
