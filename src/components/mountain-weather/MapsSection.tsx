import type { ReactNode } from 'react';
import Link from 'next/link';
import { Icon } from '@/components/icons/Icon';
import { CollapsibleSection } from '@/components/mountain-weather/CollapsibleSection';
import { MapOutlookLinks } from '@/components/mountain-weather/MapOutlookLinks';
import { OfficialMapDropdownCard } from '@/components/mountain-weather/OfficialMapDropdownCard';
import { SourceErrorNote } from '@/components/mountain-weather/SourceErrorNote';
import { ImageCaption, SourceReceipt } from '@/components/mountain-weather/kit';
import { MapImageGrid } from '@/components/mountain-weather/MapImageGrid';
import { MapRemoteImage } from '@/components/mountain-weather/MapRemoteImage';
import type { MapImageAsset, MapsSectionProps } from '@/lib/mountain-weather/map-types';
import type { OfficialMapCard } from '@/lib/mountain-weather/official-maps/types';
import {
  radarMoreForecastCards,
  radarMoreSatelliteCards,
  radarMoreSurfaceCards,
  radarMoreWinterCards,
  radarPrimarySnowCards,
} from '@/lib/mountain-weather/official-maps/radar-hub-layout';
import { NWS_RIDGE_NE_MOSAIC_DEF } from '@/lib/mountain-weather/readers/nws-ridge-radar';
import { GOES19_NE_GEOCOLOR_DEF } from '@/lib/mountain-weather/readers/goes-19-ne';
import { NOHRSC_NE_INDEX_DEF } from '@/lib/mountain-weather/readers/nohrsc-northeast-images';
import { radarSiteLabel, nwsRidgeLoopUrl } from '@/lib/mountain-weather/radar-sites';
import { SPC_CONVECTIVE_OUTLOOK_DEF } from '@/lib/mountain-weather/readers/spc-convective-outlook';

function MapCardGrid({
  cards,
  compactHonestPrint,
}: {
  cards: OfficialMapCard[];
  compactHonestPrint?: boolean;
}) {
  if (!cards.length) return null;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {cards.map((card) => (
        <OfficialMapDropdownCard key={card.product.id} card={card} compactHonestPrint={compactHonestPrint} />
      ))}
    </div>
  );
}

function SnowDepthMapTile({ depth, flat }: { depth: MapImageAsset; flat?: boolean }) {
  return (
    <figure
      className={`flex h-full flex-col space-y-2 p-3 ${flat ? 'border border-hairline bg-page' : 'rounded-sm border border-hairline bg-white/60'}`}
    >
      <figcaption className="text-sm font-bold leading-snug">Modeled snow depth · Northeast</figcaption>
      <a href={NOHRSC_NE_INDEX_DEF.url} className="block min-h-12 flex-1" target="_blank" rel="noopener noreferrer">
        <MapRemoteImage src={depth.url} alt={depth.label} expectedOk />
      </a>
      <ImageCaption label={depth.validTimeLabel} href={NOHRSC_NE_INDEX_DEF.url} prefix="Model run" />
      <p className="text-xs">
        <a href={NOHRSC_NE_INDEX_DEF.url} className="font-bold underline" target="_blank" rel="noopener noreferrer">
          NOHRSC source ›
        </a>
      </p>
    </figure>
  );
}

function MoreMapsGroup({ title, children }: { title: string; children: ReactNode }) {
  if (!children) return null;
  return (
    <div className="space-y-3">
      <h4 className="text-xs font-bold uppercase tracking-wide text-ink-2">{title}</h4>
      {children}
    </div>
  );
}

export function MapsSection({
  data,
  place,
  flatLayout = false,
}: MapsSectionProps & { flatLayout?: boolean }) {
  const radarLead = place && data.radarSite ? data.radarSite : data.radarMosaic;
  const radarSecondary =
    place && data.radarSite && data.radarMosaic && data.radarMosaic.id !== data.radarSite.id ? data.radarMosaic : null;
  const radarImages = [radarLead, radarSecondary].filter(
    (img): img is NonNullable<typeof data.radarMosaic> => Boolean(img),
  );

  const snowCards = radarPrimarySnowCards(data.officialMaps);
  const forecastCards = radarMoreForecastCards(data.officialMaps);
  const moreSatellite = radarMoreSatelliteCards(data.officialMaps);
  const moreWinter = radarMoreWinterCards(data.officialMaps);
  const moreSurface = radarMoreSurfaceCards(data.officialMaps);

  const goesLoop = data.goesGeocolorLoop;
  const glm = data.goesGlm;
  const nohrscDepth = data.nohrscSnowDepth;
  const spcDay1 = data.spcImages[0] ?? null;

  const satelliteMoreImages = [goesLoop, data.goesColor].filter(
    (img): img is NonNullable<typeof goesLoop> => Boolean(img),
  );

  const snowTileCount = snowCards.length + (nohrscDepth ? 1 : 0);
  const snowGridCols =
    snowTileCount === 3
      ? 'sm:grid-cols-3'
      : snowTileCount >= 5
        ? 'sm:grid-cols-2 lg:grid-cols-3'
        : 'sm:grid-cols-2';

  const moreHasContent =
    forecastCards.length > 0 ||
    satelliteMoreImages.length > 0 ||
    Boolean(glm) ||
    moreSatellite.length > 0 ||
    moreWinter.length > 0 ||
    moreSurface.length > 0 ||
    Boolean(spcDay1) ||
    data.outlooks.length > 0;

  const sectionPad = flatLayout ? 'px-2.5 py-2 sm:px-3 sm:py-2.5' : '';

  return (
    <div className={flatLayout ? 'divide-y divide-hairline' : 'space-y-6'}>
      <section className={`space-y-2 ${sectionPad}`}>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-heading text-tag font-bold uppercase tracking-wide text-ink-2">Live radar</h3>
            {place && data.radarSiteId ? (
              <p className="mt-1 text-caption text-ink-2">
                Nearest site: {radarSiteLabel(data.radarSiteId)} (WSR-88D) ·{' '}
                <a href={nwsRidgeLoopUrl(data.radarSiteId)} className="font-bold underline" target="_blank" rel="noopener noreferrer">
                  Full-size loop ›
                </a>
              </p>
            ) : (
              <p className="mt-1 text-caption text-ink-2">Northeast RIDGE mosaic when no single place is selected.</p>
            )}
          </div>
          {flatLayout ? (
            <Link
              href="/weather/radar"
              className="ui-press flex h-9 w-9 shrink-0 items-center justify-center rounded-control text-ink"
              aria-label="All radars"
              title="All radars"
            >
              <Icon name="more" className="h-5 w-5" />
            </Link>
          ) : null}
        </div>
        {radarImages.length ? (
          <MapImageGrid
            title={flatLayout ? '' : place && data.radarSite ? 'Nearest site and Northeast mosaic' : 'Northeast mosaic'}
            sourceUrl={NWS_RIDGE_NE_MOSAIC_DEF.url}
            images={radarImages}
            refreshNote="NWS RIDGE standard loops · about every 5 minutes"
            flat={flatLayout}
          />
        ) : (
          <p className="text-sm text-ink-2">Radar loops unavailable right now.</p>
        )}
      </section>

      <section className={`space-y-2 ${sectionPad}`}>
        <h3 className="font-heading text-tag font-bold uppercase tracking-wide text-ink-2">Snowfall &amp; snow depth</h3>
        {snowCards.length || nohrscDepth ? (
          <div className={`grid gap-3 ${snowGridCols}`}>
            {snowCards.map((card) => (
              <OfficialMapDropdownCard key={card.product.id} card={card} compactHonestPrint />
            ))}
            {nohrscDepth ? <SnowDepthMapTile depth={nohrscDepth} flat={flatLayout} /> : null}
          </div>
        ) : (
          <p className="text-sm text-ink-2">Snowfall map graphics did not load.</p>
        )}
        {!nohrscDepth ? <SourceErrorNote label="NOHRSC Northeast snow depth" href={NOHRSC_NE_INDEX_DEF.url} /> : null}
      </section>

      {moreHasContent ? (
        <CollapsibleSection
          title="More maps"
          subtitle="Forecast · satellite · lightning · winter · surface"
          defaultOpen={false}
        >
          <div className="space-y-5">
            {forecastCards.length ? (
              <MoreMapsGroup title="Forecast maps">
                <MapCardGrid cards={forecastCards} />
              </MoreMapsGroup>
            ) : null}

            {satelliteMoreImages.length || moreSatellite.length ? (
              <MoreMapsGroup title="Satellite">
                {satelliteMoreImages.length ? (
                  <MapImageGrid
                    title="GOES-19 Northeast"
                    sourceUrl={GOES19_NE_GEOCOLOR_DEF.url}
                    images={satelliteMoreImages}
                    refreshNote="NOAA STAR · GeoColor loop and still"
                  />
                ) : null}
                {moreSatellite.length ? <MapCardGrid cards={moreSatellite} /> : null}
              </MoreMapsGroup>
            ) : null}

            {glm ? (
              <MoreMapsGroup title="Lightning">
                <figure className="space-y-1">
                  <figcaption className="text-xs font-bold">{glm.label}</figcaption>
                  <MapRemoteImage src={glm.url} alt={glm.label} expectedOk />
                  <ImageCaption label={glm.validTimeLabel} href={glm.url} prefix="Valid" />
                </figure>
              </MoreMapsGroup>
            ) : null}

            {moreWinter.length ? (
              <MoreMapsGroup title="Winter and ice">
                <MapCardGrid cards={moreWinter} />
              </MoreMapsGroup>
            ) : null}

            {moreSurface.length ? (
              <MoreMapsGroup title="Surface and marine">
                <MapCardGrid cards={moreSurface} />
              </MoreMapsGroup>
            ) : null}

            {spcDay1 || data.outlooks.length ? (
              <MoreMapsGroup title="Severe weather">
                {spcDay1 ? (
                  <figure className="space-y-1">
                    <figcaption className="text-xs font-bold">{spcDay1.label}</figcaption>
                    <MapRemoteImage src={spcDay1.url} alt={spcDay1.label} expectedOk={spcDay1.httpOk} />
                    <ImageCaption label={spcDay1.validTimeLabel} href={spcDay1.pageUrl} prefix="Issued" />
                    <SourceReceipt
                      org={SPC_CONVECTIVE_OUTLOOK_DEF.org}
                      product="Day 1 convective outlook"
                      href={SPC_CONVECTIVE_OUTLOOK_DEF.url}
                    />
                  </figure>
                ) : null}
                {data.outlooks.length ? <MapOutlookLinks links={data.outlooks} /> : null}
              </MoreMapsGroup>
            ) : null}
          </div>
        </CollapsibleSection>
      ) : null}

      {place ? (
        <p className="text-sm text-ink-2">
          Interactive weather layers:{' '}
          <Link href="/map/weather" className="font-bold underline">
            Weather map ›
          </Link>
        </p>
      ) : null}

      {data.officialMaps.failedProductIds.length ? (
        <p className="text-xs text-ink-2">
          {data.officialMaps.failedProductIds.length} configured map
          {data.officialMaps.failedProductIds.length === 1 ? '' : 's'} failed HTTP check and{' '}
          {data.officialMaps.failedProductIds.length === 1 ? 'was' : 'were'} skipped.
        </p>
      ) : null}
    </div>
  );
}