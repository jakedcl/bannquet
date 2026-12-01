import type { CameraPose } from './camera-follow';

const BROWSE_3D_PITCH = 62;

/** Puts the camera back to normal browse mode after replay, honoring the 3D toggle. */
export function browsePoseAfterExit(pose: CameraPose, threeD: boolean): CameraPose {
  if (!threeD) {
    return { ...pose, pitch: 0, bearing: 0 };
  }
  return { ...pose, pitch: BROWSE_3D_PITCH };
}