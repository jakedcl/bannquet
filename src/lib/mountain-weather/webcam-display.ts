import type { WebcamKind } from '@/lib/mountain-weather/webcams';

export function webcamKindLabel(kind: WebcamKind): string {
  return kind === 'manual' ? 'Manual (snow stake)' : 'Measured (camera)';
}