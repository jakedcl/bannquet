import type { CommunityFeedFilter, CommunityTab } from '@/lib/community/hub-query';
import { browseMapHref } from '@/lib/maps/browse-map-link';
import { PEAK_FINDER_LINK } from '@/lib/sections';

export const COMMUNITY_HUB_HREF = '/community';

export function communityTabHref(tab: CommunityTab, extra: Record<string, string | undefined> = {}): string {
  if (tab === 'feed') {
    const params = new URLSearchParams();
    if (extra.filter && extra.filter !== 'all') params.set('filter', extra.filter);
    const q = params.toString();
    return q ? `${COMMUNITY_HUB_HREF}?${q}` : COMMUNITY_HUB_HREF;
  }
  if (tab === 'map') return browseMapHref('community');
  if (tab === 'peak-finder') return PEAK_FINDER_LINK.href;
  return `${COMMUNITY_HUB_HREF}?tab=members`;
}

export function communityFeedFilterHref(filter: CommunityFeedFilter): string {
  return communityTabHref('feed', { filter: filter === 'all' ? undefined : filter });
}