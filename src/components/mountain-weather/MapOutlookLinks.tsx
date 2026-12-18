import type { OutlookLink } from '@/lib/mountain-weather/map-types';

/** Official outlook product pages (thunderstorm, CPC long-range, etc.). */
export function MapOutlookLinks({ links }: { links: OutlookLink[] }) {
  if (!links.length) return null;
  return (
    <ul className="list-disc space-y-2 pl-5 text-sm">
      {links.map((link) => (
        <li key={link.id}>
          <a href={link.href} className="font-bold underline" target="_blank" rel="noopener noreferrer">
            {link.label}
          </a>
          <span className="text-xs text-ink-2"> · {link.org}</span>
        </li>
      ))}
    </ul>
  );
}