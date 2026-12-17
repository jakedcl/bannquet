import { permanentRedirect } from 'next/navigation';
import { resolveSaltwaterSlugRedirect } from '@/lib/fishing/saltwater-spot-href';

export const dynamic = 'force-dynamic';

/** Legacy short slugs → canonical `/fishing/saltwater/place/…` or tide station page. */
export default async function SaltwaterLegacySlugRedirect({ params }: { params: Promise<{ slug: string }> }) {
  const slug = (await params).slug;
  const target = resolveSaltwaterSlugRedirect(slug);
  permanentRedirect(target ?? '/fishing/saltwater');
}