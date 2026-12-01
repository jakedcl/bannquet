import {
  defaultReplaySpeed,
  isReplaySpeedAllowed,
  replaySpeedsFor,
  sampleReplay,
  timeAtDistance,
  type ReplaySample,
  type ReplaySpeed,
  type ReplayTrack,
  type RouteActivity,
} from './replay-track';

export type ReplayState = {
  hasTrack: boolean;
  routeActivity: RouteActivity | null;
  playing: boolean;
  speed: ReplaySpeed;
  visible: boolean;
  following: boolean;
  reducedMotion: boolean;
  durationSeconds: number;
};

export type ReplayFrame = ReplaySample & {
  playing: boolean;
  visible: boolean;
  kind: 'route';
  start: { lng: number; lat: number };
  speed: ReplaySpeed;
};

type Deps = {
  now?: () => number;
  raf?: (callback: () => void) => number;
  caf?: (id: number) => void;
};

const IDLE_STATE: ReplayState = {
  hasTrack: false,
  routeActivity: null,
  playing: false,
  speed: 1,
  visible: false,
  following: true,
  reducedMotion: false,
  durationSeconds: 0,
};

export class ReplayController {
  private track: ReplayTrack | null = null;
  private t = 0;
  private state: ReplayState = IDLE_STATE;
  private frameListeners = new Set<(frame: ReplayFrame) => void>();
  private stateListeners = new Set<() => void>();
  private endedListeners = new Set<() => void>();
  private rafId: number | null = null;
  private lastNow = 0;
  private holdUntil = 0;
  private readonly now: () => number;
  private readonly raf: (callback: () => void) => number;
  private readonly caf: (id: number) => void;

  constructor(deps: Deps = {}) {
    this.now = deps.now ?? (() => performance.now());
    this.raf = deps.raf ?? ((callback) => requestAnimationFrame(callback));
    this.caf = deps.caf ?? ((id) => cancelAnimationFrame(id));
  }

  getState(): ReplayState {
    return this.state;
  }

  getTrack(): ReplayTrack | null {
    return this.track;
  }

  getFrame(): ReplayFrame | null {
    if (!this.track) return null;
    return {
      ...sampleReplay(this.track, this.t),
      playing: this.state.playing,
      visible: this.state.visible,
      kind: 'route',
      start: this.track.start,
      speed: this.state.speed,
    };
  }

  subscribeFrames(listener: (frame: ReplayFrame) => void): () => void {
    this.frameListeners.add(listener);
    return () => void this.frameListeners.delete(listener);
  }

  subscribeState(listener: () => void): () => void {
    this.stateListeners.add(listener);
    return () => void this.stateListeners.delete(listener);
  }

  subscribeEnded(listener: () => void): () => void {
    this.endedListeners.add(listener);
    return () => void this.endedListeners.delete(listener);
  }

  load(track: ReplayTrack | null) {
    this.stopLoop();
    this.track = track;
    this.t = 0;
    const pickSpeed = (t: ReplayTrack): ReplaySpeed => {
      const activity = t.activity ?? 'other';
      const allowed = replaySpeedsFor(activity);
      if (this.state.hasTrack && allowed.includes(this.state.speed)) return this.state.speed;
      return defaultReplaySpeed(t.durationSeconds, activity);
    };
    this.setState(
      track
        ? {
            ...IDLE_STATE,
            hasTrack: true,
            routeActivity: track.activity ?? 'other',
            speed: pickSpeed(track),
            durationSeconds: track.durationSeconds,
            reducedMotion: this.state.reducedMotion,
          }
        : { ...IDLE_STATE, reducedMotion: this.state.reducedMotion },
    );
    this.emitFrame();
  }

  play() {
    if (!this.track) return;
    if (this.t >= this.track.durationSeconds - 0.05) this.t = 0;
    this.holdUntil = 0;
    this.setState({ ...this.state, playing: true, visible: true, following: !this.state.reducedMotion });
    this.lastNow = this.now();
    this.startLoop();
    this.emitFrame();
  }

  hold(milliseconds: number) {
    this.holdUntil = milliseconds > 0 ? this.now() + milliseconds : 0;
  }

  pause() {
    this.holdUntil = 0;
    if (!this.state.playing) return;
    this.stopLoop();
    this.setState({ ...this.state, playing: false });
    this.emitFrame();
  }

  toggle() {
    if (this.state.playing) this.pause();
    else this.play();
  }

  setSpeed(speed: ReplaySpeed) {
    if (speed === this.state.speed) return;
    if (this.track && !isReplaySpeedAllowed(speed, this.track.activity ?? 'other')) return;
    this.setState({ ...this.state, speed });
  }

  seekSeconds(seconds: number) {
    if (!this.track) return;
    this.stopLoop();
    this.t = Math.min(this.track.durationSeconds, Math.max(0, seconds));
    this.setState({ ...this.state, playing: false, visible: true });
    this.emitFrame();
  }

  seekFraction(fraction: number) {
    if (!this.track) return;
    this.seekSeconds(Math.min(1, Math.max(0, fraction)) * this.track.durationSeconds);
  }

  seekMeters(meters: number) {
    if (!this.track) return;
    this.seekSeconds(timeAtDistance(this.track, meters));
  }

  releaseCamera() {
    if (!this.state.following) return;
    this.setState({ ...this.state, following: false });
  }

  recenter() {
    if (this.state.reducedMotion || this.state.following) return;
    this.setState({ ...this.state, following: true });
    this.emitFrame();
  }

  setReducedMotion(reduced: boolean) {
    if (reduced === this.state.reducedMotion) return;
    this.setState({ ...this.state, reducedMotion: reduced, following: reduced ? false : this.state.following });
  }

  hide() {
    this.stopLoop();
    this.t = 0;
    this.setState({ ...this.state, playing: false, visible: false, following: !this.state.reducedMotion });
    this.emitFrame();
  }

  dispose() {
    this.stopLoop();
    this.frameListeners.clear();
    this.stateListeners.clear();
    this.endedListeners.clear();
  }

  private setState(next: ReplayState) {
    const changed = (Object.keys(next) as (keyof ReplayState)[]).some((key) => next[key] !== this.state[key]);
    this.state = next;
    if (changed) for (const listener of [...this.stateListeners]) listener();
  }

  private emitFrame() {
    const frame = this.getFrame();
    if (!frame) {
      for (const listener of [...this.stateListeners]) listener();
      return;
    }
    for (const listener of [...this.frameListeners]) listener(frame);
  }

  private startLoop() {
    if (this.rafId !== null) return;
    const tick = () => {
      this.rafId = null;
      if (!this.track || !this.state.playing) return;
      const now = this.now();
      if (now < this.holdUntil) {
        this.lastNow = now;
        this.emitFrame();
        this.rafId = this.raf(tick);
        return;
      }
      const elapsed = Math.min(0.25, Math.max(0, (now - this.lastNow) / 1000));
      this.lastNow = now;
      this.t += elapsed * this.state.speed;
      if (this.t >= this.track.durationSeconds) {
        this.t = this.track.durationSeconds;
        this.setState({ ...this.state, playing: false });
        this.emitFrame();
        for (const listener of [...this.endedListeners]) listener();
        return;
      }
      this.emitFrame();
      this.rafId = this.raf(tick);
    };
    this.rafId = this.raf(tick);
  }

  private stopLoop() {
    this.holdUntil = 0;
    if (this.rafId !== null) this.caf(this.rafId);
    this.rafId = null;
  }
}