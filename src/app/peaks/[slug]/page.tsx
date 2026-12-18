import { notFound, redirect } from 'next/navigation';
import { allPeaks } from '@/lib/challenges';
import { challengePeakHref } from '@/lib/mountains';

/** List peaks share the mountain place layout; keep `/peaks/...` URLs alive with a redirect. */
export default async function PeakPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const peak = allPeaks().find((item) => item.slug === slug);
  if (!peak) notFound();
  redirect(challengePeakHref(slug));
}