import type { WebcamDef } from '@/lib/mountain-weather/webcam-def';
import { webcamRepoFingerprint } from '@/lib/catalog/webcam-repo-fingerprint';

export function webcamRowFromDef(cam: WebcamDef, updatedAt = new Date()) {
  return {
    id: cam.id,
    name: cam.name,
    operator: cam.operator,
    hostCredit: cam.hostCredit,
    terms: cam.terms,
    termsNote: cam.termsNote,
    presentation: cam.presentation,
    viewUrl: cam.viewUrl,
    embedUrl: cam.embedUrl,
    stillUrl: cam.stillUrl,
    stillCredit: cam.stillCredit,
    sourceId: cam.sourceId,
    kind: cam.kind,
    state: cam.state,
    elevationFt: cam.elevationFt,
    about: cam.about,
    lat: cam.lat,
    lng: cam.lon,
    placeIds: cam.placeIds,
    excludePlaceIds: cam.excludePlaceIds,
    stationIds: cam.stationIds,
    dynamic: cam.dynamic,
    catalogOnly: cam.catalogOnly === true,
    onDemand: cam.onDemand === true,
    repoFingerprint: webcamRepoFingerprint(cam),
    updatedAt,
  };
}