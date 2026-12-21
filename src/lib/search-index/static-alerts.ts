import { ALERTS_AVALANCHE_HREF, conditionsTabHref } from '@/lib/conditions/hub-paths';
import type { SearchIndexCard } from '@/lib/search-index/types';

/** Avalanche center entry points (dynamic NWS rows load separately). */
export function buildAvalancheSearchIndexCards(): SearchIndexCard[] {
  return [
    {
      id: 'alert:mwac',
      type: 'alert',
      title: 'Mount Washington Avalanche Center',
      subtitle: 'MWAC forecast and bulletins',
      domain: 'weather',
      badge: 'MWAC',
      href: '/weather/snow/avalanche/mwac',
      keywords: ['mwac', 'avalanche', 'white mountains', 'mount washington'],
    },
    {
      id: 'alert:nysac',
      type: 'alert',
      title: 'Adirondack Avalanche Center',
      subtitle: 'NYSAC forecast and bulletins',
      domain: 'weather',
      state: 'NY',
      badge: 'NYSAC',
      href: '/weather/snow/avalanche/nysac',
      keywords: ['nysac', 'avalanche', 'adirondacks'],
    },
    {
      id: 'alert:avalanche-hub',
      type: 'alert',
      title: 'All avalanche bulletins',
      subtitle: 'MWAC, NYSAC and regional overview',
      domain: 'weather',
      badge: 'AVALANCHE',
      href: ALERTS_AVALANCHE_HREF,
      keywords: ['avalanche', 'snow', 'bulletin'],
    },
    {
      id: 'alert:nws-hub',
      type: 'alert',
      title: 'Active weather alerts',
      subtitle: 'NWS land and marine products',
      domain: 'weather',
      badge: 'NWS',
      href: conditionsTabHref('alerts'),
      keywords: ['nws', 'warning', 'watch', 'advisory'],
    },
  ];
}