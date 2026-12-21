import { permanentRedirect } from 'next/navigation';
import { nowSubTabHref } from '@/lib/conditions/hub-paths';

export default function LegacyAvalancheHubPage() {
  permanentRedirect(`${nowSubTabHref('snow')}#avalanche-overview`);
}