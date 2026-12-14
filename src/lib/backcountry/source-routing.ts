import type { BackcountryApiSourceId } from './sources';
import { BACKCOUNTRY_API_SOURCES } from './sources';
import { parseBackcountryBbox } from './parse-bbox';
import { statesForBbox } from './state-bbox';

/** National layers + state layers only when the viewport bbox touches that state. */
export function backcountrySourcesForBbox(bbox: string): BackcountryApiSourceId[] {
  const parsed = parseBackcountryBbox(bbox);
  if (!parsed) return [];

  const states = new Set(statesForBbox(parsed));
  return BACKCOUNTRY_API_SOURCES.filter((source) => {
    if (source === 'community') return true;
    if (source === 'ny-dec') return states.has('NY');
    if (source === 'nh') return states.has('NH');
    if (source === 'vt') return states.has('VT');
    if (source === 'ma') return states.has('MA');
    return true;
  });
}