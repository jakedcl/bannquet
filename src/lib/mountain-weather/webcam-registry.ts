export type { WebcamDef, WebcamKind, WebcamPresentation } from '@/lib/mountain-weather/webcam-def';
/**
 * Repo `webcams.json` only (import, deploy sync, offline URL checks, config tests).
 * Runtime pages, availability checks, and camera coordinates use `webcamCatalog`
 * and catalog station locations.
 */
export {
  findWebcamInFiles,
  webcamsFromFiles,
  webcamsFromFiles as webcams,
  findWebcamInFiles as findWebcam,
} from '@/lib/mountain-weather/webcams-from-files';