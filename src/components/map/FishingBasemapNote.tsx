import { STOCKING_LINKS } from '@/lib/fishing/freshwater-states';
import { MA_LICENSE_URL, NH_GRANIT_INFO_URL, VT_ANR_INFO_URL } from '@/lib/backcountry/sources';
import { COOPS_TIDES_INFO_URL, USGS_WATER_DATA_INFO_URL } from '@/lib/fishing/fishing-gis-types';
import {
  CT_DEEP_FISHING_URL,
  ME_IFW_FISHING_URL,
  NJ_FW_FISHING_URL,
  PA_PFBC_INFO_URL,
  RI_DEM_FISHING_URL,
} from '@/lib/fishing/fishing-source-meta';
import { NY_DEC_FISHING_INFO_URL } from '@/lib/fishing/ny-dec-types';
import { DEPTH_NOTE_LINKS } from '@/lib/maps/map-depth';

const NH_FG_INFO = 'https://www.wildlife.nh.gov/fishing';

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
      . State fishing GIS:{' '}
      <a href={NY_DEC_FISHING_INFO_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
        NYSDEC
      </a>
      ,{' '}
      <a href={VT_ANR_INFO_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
        VT ANR
      </a>
      ,{' '}
      <a href={NH_GRANIT_INFO_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
        NH GRANIT
      </a>
      {' & '}
      <a href={NH_FG_INFO} target="_blank" rel="noopener noreferrer" className={linkClass}>
        NH Fish &amp; Game
      </a>
      ,{' '}
      <a href={MA_LICENSE_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
        MassWildlife / MassGIS
      </a>
      ,{' '}
      <a href={PA_PFBC_INFO_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
        PA Fish &amp; Boat Commission
      </a>
      ,{' '}
      <a href={CT_DEEP_FISHING_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
        CT DEEP
      </a>
      ,{' '}
      <a href={NJ_FW_FISHING_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
        NJ Fish &amp; Wildlife
      </a>
      ,{' '}
      <a href={RI_DEM_FISHING_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
        RI DEM
      </a>
      ,{' '}
      <a href={ME_IFW_FISHING_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
        Maine IFW
      </a>
      . Planning use only; do not trespass. River flow from{' '}
      <a href={FISHING_NOTE_LINKS.usgs} target="_blank" rel="noopener noreferrer" className={linkClass}>
        USGS
      </a>
      {' '}
      (curated pins; extra{' '}
      <a href={USGS_WATER_DATA_INFO_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
        USGS
      </a>
      {' '}
      gages at closer zoom). Coastal tides from{' '}
      <a href={COOPS_TIDES_INFO_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
        NOAA CO-OPS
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