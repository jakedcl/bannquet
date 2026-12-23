/**
 * Run the site's own webcam check against every camera and print what is down, unknown or has no picture.
 * Usage: npx tsx scripts/mountain-weather/check-webcam-availability.ts
 */
import { mapPool } from '@/lib/map-pool';
import { checkWebcamAvailability } from '@/lib/mountain-weather/webcam-availability';
import { resolveWebcamPreviewUrl } from '@/lib/mountain-weather/webcam-preview';
import { webcamsFromFiles } from '@/lib/mountain-weather/webcams-from-files';

async function main() {
  const counts = new Map<string, number>();
  const rows = await mapPool(webcamsFromFiles(), 24, async (cam) => {
    const found = await checkWebcamAvailability(cam);
    // Mesonet and 511 stills come from cached readers that only run inside Next.
    const ownReader = cam.sourceId != null;
    const preview = ownReader ? 'own-reader' : await resolveWebcamPreviewUrl(cam, found.state, found.previewUrl ?? null);
    return { id: cam.id, kind: cam.presentation, state: found.state, reason: found.reason, preview };
  });
  for (const row of rows) {
    const key = `${row.state}, ${row.preview ? 'picture' : 'no picture'}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
    if (row.state !== 'up' || !row.preview) console.log(`${row.state}\t${row.id}\t${row.kind}\t${row.reason ?? ''}`);
  }
  console.log(Object.fromEntries(counts));
}

void main();
