import { cache } from 'react';
import { after } from 'next/server';
import { readNbmAmounts } from '@/lib/mountain-weather/readers/nbm-amounts';

/** The saved amounts answer in milliseconds; only a first-ever read is slow (it downloads the maps). */
const WAIT_MS = 2_500;

/**
 * Model snow and water amounts for one place, or null when they are not ready. A slow read never
 * holds the page: it finishes after the response and the next visit has the numbers.
 */
export const readPlaceModelAmounts = cache(async (placeId: string) => {
  const read = readNbmAmounts(placeId).catch(() => null);
  after(() => read);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), WAIT_MS);
  });
  const result = await Promise.race([read, late]);
  clearTimeout(timer);
  return result;
});
