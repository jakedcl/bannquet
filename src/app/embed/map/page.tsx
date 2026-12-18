import type { Metadata } from 'next';
import { EmbedPortfolioMap } from '@/components/map/EmbedPortfolioMap';
import { loadEmbedPortfolioMapPayload } from '@/lib/maps/embed-portfolio-map.server';

export const metadata: Metadata = {
  title: 'Map embed',
  robots: { index: false, follow: false },
};

export const revalidate = 300;

export default async function EmbedMapPage() {
  const payload = await loadEmbedPortfolioMapPayload();
  return <EmbedPortfolioMap payload={payload} />;
}