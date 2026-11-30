import { NY_DEC_INFO_URL } from '@/lib/backcountry/ny-dec';
import {
  AT_INFO_URL,
  PAD_US_INFO_URL,
  USFS_INFO_URL,
} from '@/lib/backcountry/sources';

const linkClass = 'font-bold underline underline-offset-2';

export function BackcountryBasemapNote() {
  return (
    <p className="text-caption leading-snug text-ink-2">
      Trails and facilities from{' '}
      <a href={NY_DEC_INFO_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
        NYS DEC
      </a>
      ,{' '}
      <a href={AT_INFO_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
        NPS A.T. &amp; ATC
      </a>
      ,{' '}
      <a href={USFS_INFO_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
        USDA Forest Service
      </a>
      . Open-access public land from{' '}
      <a href={PAD_US_INFO_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
        USGS PAD-US
      </a>
      . Verify conditions before you go.
    </p>
  );
}