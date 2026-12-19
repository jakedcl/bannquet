import { createHash } from 'node:crypto';
import type { WebcamDef } from '@/lib/mountain-weather/webcam-def';

/** Stable hash of the repo JSON definition for a webcam (detect file edits without touching DB-only rows). */
export function webcamRepoFingerprint(cam: WebcamDef): string {
  const payload = {
    id: cam.id,
    name: cam.name,
    operator: cam.operator,
    hostCredit: cam.hostCredit ?? null,
    terms: cam.terms,
    termsNote: cam.termsNote ?? null,
    presentation: cam.presentation,
    viewUrl: cam.viewUrl,
    embedUrl: cam.embedUrl ?? null,
    stillUrl: cam.stillUrl ?? null,
    stillCredit: cam.stillCredit ?? null,
    sourceId: cam.sourceId ?? null,
    kind: cam.kind,
    state: cam.state,
    elevationFt: cam.elevationFt ?? null,
    about: cam.about,
    lat: cam.lat ?? null,
    lon: cam.lon ?? null,
    placeIds: [...cam.placeIds].sort(),
    excludePlaceIds: [...cam.excludePlaceIds].sort(),
    stationIds: [...cam.stationIds].sort(),
    dynamic: cam.dynamic !== false,
    catalogOnly: cam.catalogOnly === true,
    onDemand: cam.onDemand === true,
  };
  return createHash('sha256').update(JSON.stringify(payload)).digest('hex');
}