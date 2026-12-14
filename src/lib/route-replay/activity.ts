import type { RouteActivity } from './replay-track';

/** Maps a Bannquet activity string to replay speed presets. */
export function routeReplayActivity(activity: string): RouteActivity {
  if (activity === 'hike') return 'hike';
  if (activity === 'bike') return 'bike';
  if (activity === 'run' || activity === 'trail_run') return 'run';
  return 'other';
}