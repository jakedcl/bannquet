import { notFound, redirect } from 'next/navigation';
import { loadCatalogPeakBySlug } from '@/lib/catalog/load-peak';
import { challengePeakHrefFromCatalog } from '@/lib/mountains';

/** List peaks share the mountain place layout; keep `/peaks/...` URLs alive with a redirect. */
export default async function PeakPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const peak = await loadCatalogPeakBySlug(slug);
  if (!peak) notFound();
  redirect(await challengePeakHrefFromCatalog(slug));
}