'use client';

import { Switcher } from '@/components/hub/Switcher';
import { browseMapHref } from '@/lib/maps/browse-map-link';

const LABELS = { photos: 'Photos', pins: 'Pins', routes: 'Routes' } as const;

/** List ↔ community map toggle for Photos, Pins and Routes index pages. */
export function CommunityIndexSwitcher({
  index,
  className = '',
}: {
  index: keyof typeof LABELS;
  className?: string;
}) {
  const listHref = `/${index}`;
  const mapHref = browseMapHref('community');
  return (
    <Switcher
      label={`${LABELS[index]} view`}
      value="list"
      className={className}
      items={[
        { id: 'list', label: 'List', href: listHref, icon: 'list' },
        { id: 'map', label: 'Map', href: mapHref, icon: 'map' },
      ]}
    />
  );
}