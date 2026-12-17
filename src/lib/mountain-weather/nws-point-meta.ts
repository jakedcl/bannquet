import { nwsApiFetch } from '@/lib/nws-api-fetch';
import { isMountainWfo, type MountainWfo } from '@/lib/mountain-weather/nws-office';

type PointBody = {
  properties?: {
    cwa?: string;
    gridId?: string;
    gridX?: number;
    gridY?: number;
  };
};

/** NWS forecast office (cwa) for a coordinate. Falls back to null when lookup fails. */
export async function readNwsOfficeAt(lat: number, lon: number): Promise<MountainWfo | null> {
  try {
    const res = await nwsApiFetch(`https://api.weather.gov/points/${lat},${lon}`);
    if (!res.ok) return null;
    const body = (await res.json()) as PointBody;
    const cwa = body.properties?.cwa?.trim();
    if (cwa && isMountainWfo(cwa)) return cwa;
    return null;
  } catch {
    return null;
  }
}