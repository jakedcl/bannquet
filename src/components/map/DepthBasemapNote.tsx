import { DEPTH_NOTE_LINKS } from '@/lib/map-depth';

const linkClass = 'font-bold underline underline-offset-2';

/** Short on-map Depth basemap note with outbound source links. */
export function DepthBasemapNote() {
  return (
    <p className="text-caption leading-snug text-ink-2">
      Depth from{' '}
      <a href={DEPTH_NOTE_LINKS.noaa} target="_blank" rel="noopener noreferrer" className={linkClass}>
        NOAA charts
      </a>
      {' · '}
      <a href={DEPTH_NOTE_LINKS.nh} target="_blank" rel="noopener noreferrer" className={linkClass}>
        NH lakes
      </a>
      {' · '}
      <a href={DEPTH_NOTE_LINKS.vt} target="_blank" rel="noopener noreferrer" className={linkClass}>
        VT lakes
      </a>
      . Not for navigation.
    </p>
  );
}