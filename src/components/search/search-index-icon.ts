import { iconForHref } from '@/lib/icons/page-icons';
import type { IconName } from '@/components/icons/Icon';
import type { SearchIndexCard } from '@/lib/search-index/types';

export function searchIndexCardIcon(card: SearchIndexCard): IconName {
  switch (card.type) {
    case 'place':
      return card.domain === 'freshwater' ? 'water' : card.domain === 'saltwater' ? 'tide' : 'mountain';
    case 'station':
      return card.domain === 'freshwater' ? 'water' : card.domain === 'saltwater' ? 'tide' : 'station';
    case 'webcam':
      return 'webcam';
    case 'alert':
      return 'alert';
    case 'map_image':
      return 'radar';
    case 'community':
      if (card.href.startsWith('/routes/')) return 'route';
      if (card.href.startsWith('/photos/')) return 'photo';
      if (card.href.startsWith('/pins/')) return 'pin';
      if (card.href.startsWith('/user/')) return 'members';
      return 'community';
    default:
      return iconForHref(card.href) ?? 'sources';
  }
}