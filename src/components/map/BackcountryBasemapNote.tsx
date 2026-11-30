import { NY_DEC_INFO_URL } from '@/lib/backcountry/ny-dec';

const linkClass = 'font-bold underline underline-offset-2';

export function BackcountryBasemapNote() {
  return (
    <p className="text-caption leading-snug text-ink-2">
      Trails and facilities from{' '}
      <a href={NY_DEC_INFO_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
        NYS DEC
      </a>
      {' '}
      Info Locator. Verify conditions before you go.
    </p>
  );
}