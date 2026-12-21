export type CommunityTab = 'feed' | 'map' | 'members' | 'peak-finder';

export function parseCommunityTab(raw?: string | string[]): CommunityTab {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (value === 'members' || value === 'peak-finder') return value;
  if (value === 'map') return 'map';
  return 'feed';
}

export type CommunityFeedFilter = 'all' | 'posts' | 'photos' | 'pins' | 'routes';

export function parseCommunityFeedFilter(raw?: string | string[]): CommunityFeedFilter {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (value === 'posts' || value === 'photos' || value === 'pins' || value === 'routes') return value;
  return 'all';
}