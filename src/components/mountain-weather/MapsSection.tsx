import type { ReactNode } from 'react';
import Link from 'next/link';
import { CollapsibleSection } from '@/components/mountain-weather/CollapsibleSection';
import { MapOutlookLinks } from '@/components/mountain-weather/MapOutlookLinks';
import { OfficialMapDropdownCard } from '@/components/mountain-weather/OfficialMapDropdownCard';
import { SourceErrorNote } from '@/components/mountain-weather/SourceErrorNote';
import { ImageCaption, SourceReceipt } from '@/components/mountain-weather/kit';
import { MapImageGrid } from '@/components/mountain-weather/MapImageGrid';
import { MapRemoteImage } from '@/components/mountain-weather/MapRemoteImage';
import type { MapsSectionProps } from '@/lib/mountain-weather/map-types';
import {
  radarMoreSatelliteCards,
  radarMoreSurfaceCards,
  radarMoreWinterCards,
  radarPrimaryForecastCards,
  radarPrimarySnowCards,
} from '@/lib/mountain-weather/official-maps/radar-hub-layout';
import { NWS_RIDGE_NE_MOSAIC_DEF } from '@/lib/mountain-weather/readers/nws-ridge-radar';
import { GOES19_NE_GEOCOLOR_DEF } from '@/lib/mountain-weather/readers/goes-19-ne';
import { NOHRSC_NE_INDEX_DEF } from '@/lib/mountain-weather/readers/nohrsc-northeast-images';
import { radarSiteLabel, nwsRidgeLoopUrl } from '@/lib/mountain-weather/radar-sites';
import { SPC_CONVECTIVE_OUTLOOK_DEF } from '@/lib/mountain-weather/readers/spc-convective-outlook';

function MapCardGrid({ cards }: { cards: ReturnType<typeof radarPrimaryForecastCards> }) {
  if (!cards.length) return null;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {cards.map((card) => (
        <OfficialMapDropdownCard key={card.product.id} card={card} />
      ))}
    </div>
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

export function MapsSection({ data, place }: MapsSectionProps) {
  const radarLead = place && data.radarSite ? data.radarSite : data.radarMosaic;
  const radarSecondary =
    place && data.radarSite && data.radarMosaic && data.radarMosaic.id !== data.radarSite.id ? data.radarMosaic : null;
  const radarImages = [radarLead, radarSecondary].filter(
    (img): img is NonNullable<typeof data.radarMosaic> => Boolean(img),
  );

  const forecastCards = radarPrimaryForecastCards(data.officialMaps);
  const snowCards = radarPrimarySnowCards(data.officialMaps);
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

  const moreHasContent =
    satelliteMoreImages.length > 0 ||
    Boolean(glm) ||
    moreSatellite.length > 0 ||
    moreWinter.length > 0 ||
    moreSurface.length > 0 ||
    Boolean(spcDay1);

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h3 className="text-sm font-bold uppercase tracking-wide">Live radar</h3>
        {place && data.radarSiteId ? (
          <p className="text-sm text-ink-2">
            Nearest site: {radarSiteLabel(data.radarSiteId)} (WSR-88D) ·{' '}
            <a href={nwsRidgeLoopUrl(data.radarSiteId)} className="font-bold underline" target="_blank" rel="noopener noreferrer">
              Full-size loop ›
            </a>
          </p>
        ) : (
          <p className="text-sm text-ink-2">Northeast RIDGE mosaic when no single place is selected.</p>
        )}
        {radarImages.length ? (
          <MapImageGrid
            title={place && data.radarSite ? 'Nearest site and Northeast mosaic' : 'Northeast mosaic'}
            sourceUrl={NWS_RIDGE_NE_MOSAIC_DEF.url}
            images={radarImages}
            refreshNote="NWS RIDGE standard loops · about every 5 minutes"
          />
        ) : (
          <p className="text-sm text-ink-2">Radar loops unavailable right now.</p>
        )}
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-bold uppercase tracking-wide">Forecast maps</h3>
        <p className="text-xs text-ink-2">Northeast NDFD zooms and local Eastern Region rain and melted snow graphics.</p>
        <MapCardGrid cards={forecastCards} />
        {!forecastCards.length ? <p className="text-sm text-ink-2">Forecast map graphics did not load.</p> : null}
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-bold uppercase tracking-wide">Snowfall accumulation</h3>
        <p className="text-xs text-ink-2">Storm totals, office snowfall forecasts, and modeled Northeast snow depth.</p>
        <MapCardGrid cards={snowCards} />
        {nohrscDepth ? (
          <figure className="space-y-1">
            <figcaption className="text-xs font-bold">{nohrscDepth.label}</figcaption>
            <MapRemoteImage src={nohrscDepth.url} alt={nohrscDepth.label} expectedOk />
            <ImageCaption label={nohrscDepth.validTimeLabel} href={NOHRSC_NE_INDEX_DEF.url} prefix="Model run" />
            <SourceReceipt org={NOHRSC_NE_INDEX_DEF.org} product="Northeast snow depth" href={NOHRSC_NE_INDEX_DEF.url} />
          </figure>
        ) : (
          <SourceErrorNote label="NOHRSC Northeast snow depth" href={NOHRSC_NE_INDEX_DEF.url} />
        )}
      </section>

      {moreHasContent ? (
        <CollapsibleSection title="More maps" subtitle="Satellite · winter · surface and severe" defaultOpen={false}>
          <div className="space-y-5">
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

            {moreWinter.length ? (
              <MoreMapsGroup title="Winter and ice">
                <MapCardGrid cards={moreWinter} />
              </MoreMapsGroup>
            ) : null}

            {glm || moreSurface.length || spcDay1 || data.outlooks.length ? (
              <MoreMapsGroup title="Severe, surface and marine">
                {glm ? (
                  <figure className="space-y-1">
                    <figcaption className="text-xs font-bold">{glm.label}</figcaption>
                    <MapRemoteImage src={glm.url} alt={glm.label} expectedOk />
                    <ImageCaption label={glm.validTimeLabel} href={glm.url} prefix="Valid" />
                  </figure>
                ) : null}
                {moreSurface.length ? <MapCardGrid cards={moreSurface} /> : null}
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