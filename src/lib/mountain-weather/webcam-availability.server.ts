import { webcamCatalog } from '@/lib/catalog/load-webcams.server';
import { mapPool } from '@/lib/map-pool';
import {
  checkWebcamAvailability,
  type WebcamAvailability,
} from '@/lib/mountain-weather/webcam-availability';
import { unstable_cache } from 'next/cache';

const CACHE_SECONDS = 15 * 60;
/** Checking the whole catalog at once made our own requests time out. */
const CHECK_CONCURRENCY = 24;

async function loadAllWebcamAvailabilityUncached(): Promise<Record<string, WebcamAvailability>> {
  const defs = await webcamCatalog();
  const pairs = await mapPool(
    defs,
    CHECK_CONCURRENCY,
    async (webcam) => [webcam.id, await checkWebcamAvailability(webcam)] as const,
  );
  return Object.fromEntries(pairs);
}

const loadAllWebcamAvailabilityCached = unstable_cache(
  loadAllWebcamAvailabilityUncached,
  ['webcam-availability-v6'],
  { revalidate: CACHE_SECONDS, tags: ['webcam-availability'] },
);

export async function loadWebcamAvailabilityMap(): Promise<ReadonlyMap<string, WebcamAvailability>> {
  const record = await loadAllWebcamAvailabilityCached();
  return new Map(Object.entries(record));
}

export async function loadWebcamAvailability(id: string): Promise<WebcamAvailability | null> {
  const map = await loadWebcamAvailabilityMap();
  return map.get(id) ?? null;
}
