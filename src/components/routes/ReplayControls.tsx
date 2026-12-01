'use client';

import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { Button, chipClass } from '@/components/hub/Button';
import { ReplayController } from '@/lib/route-replay/replay-controller';
import { replaySpeedsFor } from '@/lib/route-replay/replay-track';

function useReplayState(replay: ReplayController) {
  const subscribe = useCallback((callback: () => void) => replay.subscribeState(callback), [replay]);
  const getState = useCallback(() => replay.getState(), [replay]);
  return useSyncExternalStore(subscribe, getState, getState);
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
      <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
      <rect x="6" y="5" width="4" height="14" rx="1.2" />
      <rect x="14" y="5" width="4" height="14" rx="1.2" />
    </svg>
  );
}

function RecenterIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
      <circle cx="12" cy="12" r="3.2" />
      <path d="M12 3v3M12 18v3M3 12h3M18 12h3" />
    </svg>
  );
}

type Props = {
  replay: ReplayController;
  onPlay: () => void;
  onStop: () => void;
};

export function ReplayControls({ replay, onPlay, onStop }: Props) {
  const state = useReplayState(replay);
  const showRecenter = state.visible && !state.following && !state.reducedMotion;
  const showScrub = state.hasTrack && state.durationSeconds > 0;
  const ended = state.visible && !state.playing && state.durationSeconds > 0
    && replay.getFrame()?.fraction === 1;

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => replay.setReducedMotion(mq.matches);
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [replay]);

  if (!state.hasTrack) return null;

  return (
    <div aria-label="Route replay controls" className="hub-bar flex flex-col gap-3 border-t border-brown/25 bg-surface-gray/95 px-3 py-3">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Replay this route">
        <Button
          kind="green"
          size="lg"
          type="button"
          onClick={() => (state.playing ? replay.pause() : onPlay())}
          aria-label={state.playing ? 'Pause replay' : ended ? 'Replay again' : 'Play route replay'}
          className="min-h-11 gap-2"
        >
          {state.playing ? <PauseIcon /> : <PlayIcon />}
          {state.playing ? 'Pause' : ended ? 'Again' : 'Play'}
        </Button>
        <div className="flex min-h-11 items-center gap-1 rounded well bg-white p-1" role="group" aria-label="Replay speed">
          {replaySpeedsFor(state.routeActivity).map((speed) => (
            <button
              key={speed}
              type="button"
              aria-pressed={state.speed === speed}
              onClick={() => replay.setSpeed(speed)}
              aria-label={`${speed} times speed`}
              className={chipClass(state.speed === speed, 'min-h-10 min-w-11 px-2.5 text-sm font-bold')}
            >
              {speed}×
            </button>
          ))}
        </div>
        {showRecenter ? (
          <Button
            kind="gray"
            size="lg"
            type="button"
            onClick={() => replay.recenter()}
            aria-label="Re-center the camera on the marker"
            className="min-h-11 gap-2"
          >
            <RecenterIcon />
            Re-center
          </Button>
        ) : null}
        {state.visible ? (
          <Button
            kind="brown"
            size="lg"
            type="button"
            onClick={onStop}
            aria-label="Stop replay and return to the map"
            className="min-h-11"
          >
            Stop
          </Button>
        ) : null}
      </div>
      {showScrub ? (
        <label className="flex min-h-11 flex-col gap-1 text-sm font-bold text-ink">
          <span className="sr-only">Scrub along the route</span>
          <input
            type="range"
            min={0}
            max={1000}
            step={1}
            value={Math.round((replay.getFrame()?.fraction ?? 0) * 1000)}
            onChange={(event) => replay.seekFraction(Number(event.target.value) / 1000)}
            className="w-full"
            aria-valuemin={0}
            aria-valuemax={1000}
            aria-valuenow={Math.round((replay.getFrame()?.fraction ?? 0) * 1000)}
          />
        </label>
      ) : null}
    </div>
  );
}