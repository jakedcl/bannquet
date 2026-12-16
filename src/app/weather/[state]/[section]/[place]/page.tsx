import { notFound, permanentRedirect } from 'next/navigation';
import {
  getMountainPlace,
  isMountainStateSlug,
  resolveMountainStateSlug,
} from '@/lib/mountain-weather/places';
import { placeHref } from '@/lib/mountain-weather/slugs';

export default async function LegacyMountainPlacePage({
  params,
  searchParams,
}: {
  params: Promise<{ state: string; section: string; place: string }>;
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const { state: stateParam, section: sectionId, place: placeId } = await params;
  if (!isMountainStateSlug(stateParam)) notFound();
  const stateCode = resolveMountainStateSlug(stateParam);
  if (!stateCode) notFound();
  const place = getMountainPlace(stateCode, sectionId, placeId);
  if (!place) notFound();
  const rawTab = (await searchParams).tab;
  const tab = Array.isArray(rawTab) ? rawTab[0] : rawTab;
  const base = placeHref(place.id);
  permanentRedirect(tab ? `${base}?tab=${encodeURIComponent(tab)}` : base);
}