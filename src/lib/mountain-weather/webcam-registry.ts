export type { WebcamDef, WebcamKind, WebcamPresentation } from '@/lib/mountain-weather/webcam-def';
/**
 * Repo `webcams.json` only (offline checks, availability probes, config tests).
 * Runtime pages and search use `webcamCatalog` from `@/lib/catalog/load-webcams.server`.
 */
export {
  findWebcamInFiles,
  webcamsFromFiles,
  webcamsFromFiles as webcams,
  findWebcamInFiles as findWebcam,
} from '@/lib/mountain-weather/webcams-from-files';