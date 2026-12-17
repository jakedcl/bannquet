import { loadMountainGauges } from '@/lib/fishing/usgs';
import { loadFailed } from '@/lib/load-error';
import { webcamPosition } from '@/lib/mountain-weather/place-webcams';
import { riverStationRows } from '@/lib/mountain-weather/water-stations';
import { standaloneWebcams, type WebcamDef } from '@/lib/mountain-weather/webcams';

/** A camera with its pin: its own coordinates, or its first station's. */
export function withWebcamPosition<T extends Parameters<typeof webcamPosition>[0]>(
  cam: T,
): T & { lat: number | null; lon: number | null } {
  const pos = webcamPosition(cam);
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

export function standaloneCameraDefs(): Array<WebcamDef & { lat: number | null; lon: number | null }> {
  return standaloneWebcams().map(withWebcamPosition);
}
