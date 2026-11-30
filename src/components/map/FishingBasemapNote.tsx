import { STOCKING_LINKS } from '@/lib/fishing/freshwater-states';
import { NY_DEC_FISHING_INFO_URL } from '@/lib/fishing/ny-dec-types';
import { DEPTH_NOTE_LINKS } from '@/lib/map-depth';

export const FISHING_NOTE_LINKS = {
  ...DEPTH_NOTE_LINKS,
  usgs: 'https://api.waterdata.usgs.gov/',
  nyStocking: STOCKING_LINKS.ny?.[0]?.href ?? 'https://data.ny.gov/Recreation/Fish-Stocking-Lists-Actual-Beginning-2011/e52k-ymww',
  meStocking: STOCKING_LINKS.me?.[0]?.href ?? 'https://www.maine.gov/ifw/docs/current_stocking_report.pdf',
} as const;

const linkClass = 'font-bold underline underline-offset-2';

/** On-map Fishing basemap note with outbound source links. */
export function FishingBasemapNote() {
  return (
    <p className="text-caption leading-snug text-ink-2">
      Bathymetry from{' '}
      <a href={FISHING_NOTE_LINKS.noaa} target="_blank" rel="noopener noreferrer" className={linkClass}>
        NOAA charts
      </a>
      {' · '}
      <a href={FISHING_NOTE_LINKS.nh} target="_blank" rel="noopener noreferrer" className={linkClass}>
        NH lakes
      </a>
      {' · '}
      <a href={FISHING_NOTE_LINKS.vt} target="_blank" rel="noopener noreferrer" className={linkClass}>
        VT lakes
      </a>
      . NY water data from{' '}
      <a href={NY_DEC_FISHING_INFO_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
        NYSDEC
      </a>
      . Flow from{' '}
      <a href={FISHING_NOTE_LINKS.usgs} target="_blank" rel="noopener noreferrer" className={linkClass}>
        USGS
      </a>
      . Stocking from{' '}
      <a href={FISHING_NOTE_LINKS.nyStocking} target="_blank" rel="noopener noreferrer" className={linkClass}>
        NY
      </a>
      {' & '}
      <a href={FISHING_NOTE_LINKS.meStocking} target="_blank" rel="noopener noreferrer" className={linkClass}>
        ME
      </a>
      . Not for navigation.
    </p>
  );
}