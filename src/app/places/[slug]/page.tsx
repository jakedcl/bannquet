import { notFound, redirect } from 'next/navigation';
import PageWrapper from '@/components/ui/PageWrapper';
import { HubPage } from '@/components/hub/Page';
import { HomePlaceSelector } from '@/components/home/HomePlaceSelector';
import { MountainPlacePageContent } from '@/components/mountain-weather/MountainPlacePageContent';
import { loadPlaceHeroSelectorRows } from '@/lib/places/place-hero-selector-rows';
import { mountainPlaceTabOf } from '@/lib/mountain-weather/mountain-place-tabs';
import { canonicalPlaceId, placeHref } from '@/lib/mountain-weather/slugs';
import {
  mountainPageCanonicalId,
  resolveMountainPageCatalog,
} from '@/lib/mountains/mountain-page-catalog';

export const dynamic = 'force-dynamic';
/** Sections stream in as sources answer; the project's 15 s default cut the page off mid-stream. */
export const maxDuration = 60;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const catalog = await resolveMountainPageCatalog((await params).slug);
  if (!catalog) return { title: 'Place' };
  return {
    title: catalog.name,
    alternates: { canonical: placeHref(mountainPageCanonicalId(catalog)) },
  };
}

export default async function MountainPlacePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const { slug } = await params;
  const selectorPlacesPromise = loadPlaceHeroSelectorRows();
  const catalog = await resolveMountainPageCatalog(slug);
  if (!catalog) notFound();
  const canonicalId = mountainPageCanonicalId(catalog);
  const tab = mountainPlaceTabOf((await searchParams).tab, canonicalId);
  if (canonicalPlaceId(slug) !== canonicalId) {
    redirect(placeHref(canonicalId));
  }
  const { state: stateCode, sectionTitle, ...place } = catalog;
  const path = placeHref(canonicalId);
  const tabHref = (id: typeof tab) => (id === 'forecast' ? path : `${path}?tab=${id}`);
  const eyebrow = `Mountains · ${sectionTitle} · ${stateCode.toUpperCase()}${place.elevationFt != null ? ` · ${place.elevationFt.toLocaleString('en-US')} ft` : ''}`;
  return (
    <PageWrapper leaf={place.name}>
      <HubPage
        title={place.name}
        width="6xl"
        titleBlock={
          <HomePlaceSelector
            variant="hero"
            current={{ slug: canonicalId, name: place.name, badge: eyebrow }}
            places={await selectorPlacesPromise}
            placeLinkMode="place"
            activeTab={tab}
          />
        }
      >
        <MountainPlacePageContent catalog={catalog} tab={tab} path={path} tabHref={tabHref} />
      </HubPage>
    </PageWrapper>
  );
}