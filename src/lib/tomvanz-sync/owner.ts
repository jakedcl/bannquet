import {
  JAKE_OWNER_ID,
  JOHN_OWNER_ID,
  TOMVANZ_OWNER_ID,
} from './constants';

export type SanityDroneEntry = {
  model?: string | null;
  pilot?: string | null;
  serial?: string | null;
};

export type SanityPhotoFlight = {
  aircraftSerial?: string | null;
  aircraft?: string | null;
} | null;

export type PhotoOwnerInput = {
  bodySerialNumber?: string | null;
  cameraModel?: string | null;
  flight?: SanityPhotoFlight;
};

export type DronePilotMaps = {
  serialToUserId: Map<string, string>;
  mavicAirUserId: string | null;
};

const MAVIC_AIR_CAMERA_MODELS = new Set(['FC2103', 'FC7203']);

/** Known DSLR/drone body serials from EXIF (not in siteSettings.drones). */
export const EXIF_BODY_SERIAL_TO_USER_ID: Record<string, string> = {
  '53HFN720M6XG8Z': TOMVANZ_OWNER_ID,
  '53HQNBT0M50CVU': JOHN_OWNER_ID,
};

function pilotNameToUserId(pilot: string | null | undefined): string | null {
  const name = pilot?.trim().toLowerCase();
  if (!name) return null;
  if (name === 'tom') return TOMVANZ_OWNER_ID;
  if (name === 'john') return JOHN_OWNER_ID;
  if (name === 'jake') return JAKE_OWNER_ID;
  return null;
}

function isMavicAirModel(model: string | null | undefined): boolean {
  if (!model) return false;
  const normalized = model.trim();
  if (MAVIC_AIR_CAMERA_MODELS.has(normalized)) return true;
  return normalized.toLowerCase().includes('mavic air');
}

export function buildDronePilotMaps(drones: SanityDroneEntry[] | null | undefined): DronePilotMaps {
  const serialToUserId = new Map<string, string>();
  let mavicAirUserId: string | null = null;

  for (const entry of drones ?? []) {
    const userId = pilotNameToUserId(entry.pilot);
    if (!userId) continue;
    const serial = entry.serial?.trim();
    if (serial) serialToUserId.set(serial, userId);
    if (isMavicAirModel(entry.model)) mavicAirUserId = userId;
  }

  return { serialToUserId, mavicAirUserId };
}

/**
 * Resolve Bannquet user_id for a synced tomvanz photo.
 * Priority: EXIF body serial → flight aircraft serial → Mavic Air camera/aircraft → Tom.
 */
export function resolvePhotoOwnerId(
  input: PhotoOwnerInput,
  maps: DronePilotMaps,
): string {
  const bodySerial = input.bodySerialNumber?.trim();
  if (bodySerial && EXIF_BODY_SERIAL_TO_USER_ID[bodySerial]) {
    return EXIF_BODY_SERIAL_TO_USER_ID[bodySerial]!;
  }

  const aircraftSerial = input.flight?.aircraftSerial?.trim();
  if (aircraftSerial) {
    const fromDrone = maps.serialToUserId.get(aircraftSerial);
    if (fromDrone) return fromDrone;
  }

  if (maps.mavicAirUserId) {
    const cameraModel = input.cameraModel?.trim();
    if (cameraModel && MAVIC_AIR_CAMERA_MODELS.has(cameraModel)) return maps.mavicAirUserId;
    const aircraft = input.flight?.aircraft?.trim();
    if (aircraft && isMavicAirModel(aircraft)) return maps.mavicAirUserId;
  }

  return TOMVANZ_OWNER_ID;
}

/** Tracks from tomvanz rarely carry pilot metadata; default to Tom. */
export function resolveTrackOwnerId(): string {
  return TOMVANZ_OWNER_ID;
}