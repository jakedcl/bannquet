/**
 * Capture time from a DJI file name, for photos whose EXIF has no date.
 * DJI Fly exports (`dji_fly_YYYYMMDD_HHMMSS_…_optimized.jpg`) carry GPS but no
 * DateTimeOriginal. Same rule as tomvanz.com (`src/lib/photo-taken-at.ts` there),
 * so a photo gets the same time on both sites.
 */

/** DJI Fly export: `dji_fly_YYYYMMDD_HHMMSS_…`. */
const DJI_FLY = /dji_fly_(\d{4})(\d{2})(\d{2})_(\d{2})(\d{2})(\d{2})/i;
/** Drone camera roll: `DJI_YYYYMMDDHHMMSS_…`. */
const DJI_STAMP = /dji_(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/i;

/** US Eastern daylight time: second Sunday in March to first Sunday in November. */
function isEasternDaylightTime(year: number, month: number, day: number): boolean {
  if (month < 3 || month > 11) return false;
  if (month > 3 && month < 11) return true;
  const firstSunday = 1 + ((7 - new Date(Date.UTC(year, month - 1, 1)).getUTCDay()) % 7);
  if (month === 3) return day >= firstSunday + 7;
  return day < firstSunday;
}

/** The file name's clock is local time on the phone; the crew is all in US Eastern. */
function easternLocalToIso(parts: number[]): string | null {
  const [year, month, day, hour, minute, second] = parts as [number, number, number, number, number, number];
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59 || second > 59) return null;
  const offsetHours = isEasternDaylightTime(year, month, day) ? 4 : 5;
  const ms = Date.UTC(year, month - 1, day, hour + offsetHours, minute, second);
  // Reject nonsense stamps: before 2010 or more than a day in the future.
  if (ms < Date.UTC(2010, 0, 1) || ms > Date.now() + 86_400_000) return null;
  return new Date(ms).toISOString();
}

export function takenAtFromFileName(fileName: string | null | undefined): string | null {
  if (!fileName) return null;
  const match = fileName.match(DJI_FLY) ?? fileName.match(DJI_STAMP);
  if (!match) return null;
  return easternLocalToIso(match.slice(1, 7).map(Number));
}
