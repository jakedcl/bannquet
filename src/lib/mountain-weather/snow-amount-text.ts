/** Snow in inches as text. Sources send a trace as a tiny number (0.001, 0.0001); say so instead of printing it. */
export function snowInchesText(inches: number): string {
  if (inches > 0 && inches < 0.1) return 'Trace';
  return `${Math.round(inches * 100) / 100} in`;
}
