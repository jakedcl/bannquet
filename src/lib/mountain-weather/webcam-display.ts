import type { WebcamKind } from '@/lib/mountain-weather/webcam-def';

export function webcamKindLabel(kind: WebcamKind): string {
  return kind === 'manual' ? 'Manual (snow stake)' : 'Measured (camera)';
}