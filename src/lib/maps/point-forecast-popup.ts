/** Wind line for brief map forecast chips (corner row on pin popups). */
export function windDetail(windSpeed: string | null, windDirection: string | null): string | null {
  const speed = windSpeed?.trim();
  if (!speed) return null;
  const dir = windDirection?.trim();
  if (dir && dir !== 'N' && dir !== 'Calm') {
    return `Wind ${dir} ${speed}`;
  }
  return `Wind ${speed}`;
}