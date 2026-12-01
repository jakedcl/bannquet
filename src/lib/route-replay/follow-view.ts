import type { ReplaySpeed } from './replay-track';
import { FOLLOW_PITCH, FOLLOW_ZOOM_ROUTE } from './camera-follow';

/** Follow zoom and pitch: fast route replay pulls up and flattens. */
export function followView(speed: ReplaySpeed, threeD = true): { zoom: number; pitch: number } {
  if (!threeD) {
    const base = { zoom: FOLLOW_ZOOM_ROUTE - 0.2, pitch: 0 };
    if (speed === 1) return base;
    if (speed === 32) return { zoom: 16.2, pitch: 0 };
    return { zoom: 15, pitch: 0 };
  }
  const base = { zoom: FOLLOW_ZOOM_ROUTE, pitch: FOLLOW_PITCH };
  if (speed === 1) return base;
  if (speed === 32 || speed === 100) return { zoom: 16.4, pitch: 56 };
  return { zoom: 15.2, pitch: 50 };
}