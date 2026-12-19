import { loadMountainGauges } from '@/lib/fishing/usgs';
import { loadFailed } from '@/lib/load-error';
import { webcamPosition } from '@/lib/mountain-weather/place-webcams';
import { riverStationRows } from '@/lib/mountain-weather/water-stations';
import { standaloneWebcams } from '@/lib/mountain-weather/webcams.server';
import type { WebcamDef } from '@/lib/mountain-weather/webcam-def';

/** A camera with its pin: its own coordinates, or its first station's. */
export async function withWebcamPosition<T extends Parameters<typeof webcamPosition>[0]>(
  cam: T,
): Promise<T & { lat: number | null; lon: number | null }> {
  const pos = await webcamPosition(cam);
  return { ...cam, lat: pos?.lat ?? null, lon: pos?.lon ?? null };
}

export async function loadRiverStationPanelRows() {
  try {
    return { rows: riverStationRows(await loadMountainGauges(), Date.now()), error: null as string | null };
  } catch (err) {
    return {
      rows: [],
      error: loadFailed('river gauges', err, 'The river gauges did not load. Try again in a minute.'),
    };
  }
}

export async function standaloneCameraDefs(): Promise<Array<WebcamDef & { lat: number | null; lon: number | null }>> {
  return Promise.all((await standaloneWebcams()).map(withWebcamPosition));
}
