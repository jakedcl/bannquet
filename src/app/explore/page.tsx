import type { Metadata } from 'next';
import { ExploreIndexClient } from '@/components/search/ExploreIndexClient';

export const metadata: Metadata = {
  title: 'Explore',
  description: 'Search places, stations, webcams, alerts, maps, and community items across Bannquet.',
};

export default function ExplorePage() {
  return <ExploreIndexClient />;
}