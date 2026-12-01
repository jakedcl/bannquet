import { easeToward } from './camera-follow';

/** Smooths readings that jump when terrain tiles load. */
export class LowPass {
  private value: number | null = null;

  constructor(private readonly tauSeconds = 0.2) {}

  next(target: number, dtSeconds: number): number {
    this.value = this.value === null ? target : easeToward(this.value, target, dtSeconds, this.tauSeconds);
    return this.value;
  }

  reset() {
    this.value = null;
  }
}