import { NY_DEC_INFO_URL } from '@/lib/backcountry/ny-dec';
import {
  AT_INFO_URL,
  MA_DCR_INFO_URL,
  MA_LICENSE_URL,
  NH_DESC_INFO_URL,
  NH_GRANIT_INFO_URL,
  PAD_US_INFO_URL,
  USFS_INFO_URL,
  VT_ANR_INFO_URL,
} from '@/lib/backcountry/sources';

const linkClass = 'font-bold underline underline-offset-2';

export function BackcountryBasemapNote() {
  return (
    <p className="text-caption leading-snug text-ink-2">
      State layers:{' '}
      <a href={NY_DEC_INFO_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
        NYS DEC
      </a>
      ,{' '}
      <a href={NH_GRANIT_INFO_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
        NH GRANIT
      </a>
      {' / '}
      <a href={NH_DESC_INFO_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
        NH DESC
      </a>
      ,{' '}
      <a href={VT_ANR_INFO_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
        VT ANR
      </a>
      ,{' '}
      <a href={MA_DCR_INFO_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
        MA DCR
      </a>
      {' '}
      (
      <a href={MA_LICENSE_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
        MassGIS license
      </a>
      ).
      Federal:{' '}
      <a href={AT_INFO_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
        NPS A.T. &amp; ATC
      </a>
      ,{' '}
      <a href={USFS_INFO_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
        USDA Forest Service
      </a>
      ,{' '}
      <a href={PAD_US_INFO_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
        USGS PAD-US
      </a>
      . Verify conditions before you go.
    </p>
  );
}