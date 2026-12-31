import { notFound, redirect } from 'next/navigation';
import PageWrapper from '@/components/ui/PageWrapper';
import { MountainPlacePageContent } from '@/components/mountain-weather/MountainPlacePageContent';
import { ConditionsHubSwitcher } from '@/components/conditions/ConditionsHubSwitcher';
import { HomePlaceSelector } from '@/components/home/HomePlaceSelector';
import { loadPlaceHeroSelectorRows } from '@/lib/places/place-hero-selector-rows';
import { canonicalPlaceId, placeHref } from '@/lib/mountain-weather/slugs';
import { DEFAULT_HOME_PLACE_SLUG, homePlaceHref } from '@/lib/conditions/home-place-paths';
import { readHomePlaceCookie, readHomePlaceParam } from '@/lib/conditions/home-place';
import { mountainPlaceTabOf, type MountainPlaceTabId } from '@/lib/mountain-weather/mountain-place-tabs';
import {
  mountainPageCanonicalId,
  resolveMountainPageCatalog,
} from '@/lib/mountains/mountain-page-catalog';

export async function HomePlacePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const selectorPlacesPromise = loadPlaceHeroSelectorRows();
  const cookieSlug = await readHomePlaceCookie();
  const fromQuery = readHomePlaceParam(params.place);
  let slug = fromQuery ?? cookieSlug ?? DEFAULT_HOME_PLACE_SLUG;

  let catalog = await resolveMountainPageCatalog(slug);
  if (!catalog) {
    slug = DEFAULT_HOME_PLACE_SLUG;
    catalog = await resolveMountainPageCatalog(slug);
  }
  if (!catalog) notFound();

  const canonicalId = mountainPageCanonicalId(catalog);
  if (canonicalPlaceId(slug) !== canonicalId) {
    redirect(homePlaceHref(canonicalId, mountainPlaceTabOf(params.tab, canonicalId)));
  }

  const tab = mountainPlaceTabOf(params.tab, canonicalId);
  const tabHref = (id: MountainPlaceTabId) => homePlaceHref(canonicalId, id);
  const path = placeHref(canonicalId);
  const { state: stateCode, sectionTitle, ...place } = catalog;
  const eyebrow = `Mountains · ${sectionTitle} · ${stateCode.toUpperCase()}${place.elevationFt != null ? ` · ${place.elevationFt.toLocaleString('en-US')} ft` : ''}`;

  const selectorPlaces = await selectorPlacesPromise;

  return (
    <PageWrapper leaf={place.name}>
      <div className="mx-auto w-full max-w-6xl bg-surface px-3 pt-3 sm:px-4 md:hidden">
        <ConditionsHubSwitcher value={null} className="w-full sm:w-fit" />
      </div>
      <MountainPlacePageContent
        catalog={catalog}
        tab={tab}
        path={path}
        tabHref={tabHref}
        selector={
          <HomePlaceSelector
            variant="hero"
            current={{ slug: canonicalId, name: place.name, badge: eyebrow }}
            places={selectorPlaces}
            placeLinkMode="home"
            activeTab={tab}
          />
        }
      />
    </PageWrapper>
  );
}
