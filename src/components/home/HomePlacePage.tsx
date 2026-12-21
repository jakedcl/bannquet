import { Suspense } from 'react';
import { notFound, redirect } from 'next/navigation';
import PageWrapper from '@/components/ui/PageWrapper';
import { HubPage } from '@/components/hub/Page';
import { MountainPlacePageContent } from '@/components/mountain-weather/MountainPlacePageContent';
import { ConditionsAlertsStrip } from '@/components/conditions/ConditionsAlertsStrip';
import { HomePlaceSelector, type HomePlaceSelectorRow } from '@/components/home/HomePlaceSelector';
import { buildHomePlaceSelectorRows } from '@/lib/places-directory';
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

  const selectorPlaces = selectorRowsFromDirectory();

  return (
    <PageWrapper leaf={place.name}>
      <HubPage
        title={place.name}
        width="3xl"
        titleBlock={
          <HomePlaceSelector
            variant="hero"
            current={{ slug: canonicalId, name: place.name, badge: eyebrow }}
            places={selectorPlaces}
          />
        }
      >
        <Suspense fallback={null}>
          <ConditionsAlertsStrip />
        </Suspense>
        <MountainPlacePageContent catalog={catalog} tab={tab} path={path} tabHref={tabHref} />
      </HubPage>
    </PageWrapper>
  );
}

function selectorRowsFromDirectory(): HomePlaceSelectorRow[] {
  return buildHomePlaceSelectorRows().map((row) => {
    const mountainSlug =
      row.kind === 'mountain' && row.href.startsWith('/places/')
        ? row.href.slice('/places/'.length)
        : null;
    return {
      id: row.id,
      name: row.name,
      kind: row.kind,
      href: row.href,
      stateName: row.stateName,
      sectionTitle: row.sectionTitle,
      mountainSlug,
    };
  });
}