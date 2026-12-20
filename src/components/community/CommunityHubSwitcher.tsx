'use client';

import { Switcher } from '@/components/hub/Switcher';
import type { CommunityTab } from '@/lib/community/hub-query';
import { communityTabHref } from '@/lib/community/hub-paths';
import { PEAK_FINDER_LINK } from '@/lib/sections';

export function CommunityHubSwitcher({ value }: { value: CommunityTab }) {
  return (
    <Switcher
      label="Community"
      value={value}
      className="w-full min-w-0 max-w-full sm:w-auto"
      items={[
        { id: 'feed', label: 'Feed', href: communityTabHref('feed'), icon: 'post' },
        { id: 'map', label: 'Map', href: communityTabHref('map'), icon: 'map' },
        { id: 'members', label: 'Members', href: communityTabHref('members'), icon: 'members' },
        { id: 'peak-finder', label: PEAK_FINDER_LINK.label, href: communityTabHref('peak-finder'), icon: 'mountain' },
      ]}
    />
  );
}