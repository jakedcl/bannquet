/**
 * A route can hide its start and end, like a privacy zone. The first and last
 * stretch is cut off on the server, so nobody but the owner ever receives it.
 * Distance and elevation stay whole.
 */
export const HIDDEN_END_METERS = 400;

/** A short route never loses more than a quarter at each end. */
export const MAX_HIDDEN_SHARE = 0.25;

export function seesWholeRoute(route: { hideEnds: boolean; ownerId: string | null }, viewerId: string | null): boolean {
  if (!route.hideEnds) return true;
  return Boolean(viewerId && route.ownerId && route.ownerId === viewerId);
}
