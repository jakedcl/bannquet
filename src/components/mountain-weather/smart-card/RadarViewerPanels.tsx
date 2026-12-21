import Link from 'next/link';
import { MapImageGrid } from '@/components/mountain-weather/MapImageGrid';
import { MapRemoteImage } from '@/components/mountain-weather/MapRemoteImage';
import { MapOutlookLinks } from '@/components/mountain-weather/MapOutlookLinks';
import { OfficialMapDropdownCard } from '@/components/mountain-weather/OfficialMapDropdownCard';
import { OfficialMapsPanel } from '@/components/mountain-weather/OfficialMapsPanel';
import { SourceErrorNote } from '@/components/mountain-weather/SourceErrorNote';
import { ImageCaption, SourceReceipt } from '@/components/mountain-weather/kit';
import { MountainWeatherPlacesMap } from '@/components/mountain-weather/MountainWeatherPlacesMapLazy';
import type { MapsSectionProps } from '@/lib/mountain-weather/map-types';
import { groupOfficialMapsBundle, outlookOrgToSourceKey } from '@/lib/mountain-weather/official-maps/source-groups';
import { NWS_ALERTS_MAP_URL } from '@/lib/mountain-weather/read-place-maps';
import { NWS_RIDGE_NE_MOSAIC_DEF } from '@/lib/mountain-weather/readers/nws-ridge-radar';
import { GOES19_NE_GEOCOLOR_DEF } from '@/lib/mountain-weather/readers/goes-19-ne';
import { radarSiteLabel, nwsRidgeLoopUrl } from '@/lib/mountain-weather/radar-sites';
import { NWS_ALERTS_ACTIVE_NE_DEF as ALERTS_DEF } from '@/lib/mountain-weather/readers/nws-alerts-active-ne';
import { SPC_CONVECTIVE_OUTLOOK_DEF } from '@/lib/mountain-weather/readers/spc-convective-outlook';
import { RadarViewerCard } from '@/components/mountain-weather/smart-card/RadarViewerCard';
import { WEATHER_INTERACTIVE_MAP_HREF } from '@/lib/maps/map-types';

function formatValid(summary: { effective: string | null; expires: string | null; onset: string | null; ends: string | null }) {
  const from = summary.effective ?? summary.onset;
  const to = summary.expires ?? summary.ends;
  if (from && to) return `${from} – ${to}`;
  if (from) return `from ${from}`;
  if (to) return `until ${to}`;
  return null;
}

function RadarPanel({ data, place }: MapsSectionProps) {
  const radarImages = [data.radarMosaic, data.radarSite].filter((img): img is NonNullable<typeof data.radarMosaic> => Boolean(img));
  if (!radarImages.length) return <p className="text-sm text-ink-2">Radar imagery unavailable.</p>;
  return (
  <div className="space-y-3">
      {place && data.radarSiteId ? (
        <p className="text-caption text-ink-2">
          Nearest: {radarSiteLabel(data.radarSiteId)} ·{' '}
          <a href={nwsRidgeLoopUrl(data.radarSiteId)} className="font-bold underline" target="_blank" rel="noopener noreferrer">
            Full loop ›
          </a>
        </p>
      ) : null}
      <MapImageGrid
        title="Northeast mosaic and nearest site"
        sourceUrl={NWS_RIDGE_NE_MOSAIC_DEF.url}
        images={radarImages}
        refreshNote="RIDGE · ~5 min refresh"
      />
    </div>
  );
}

function SatellitePanel({ data }: { data: MapsSectionProps['data'] }) {
  const satelliteImages = [data.goesColor].filter((img): img is NonNullable<typeof data.goesColor> => Boolean(img));
  if (!satelliteImages.length) return <p className="text-sm text-ink-2">Satellite imagery unavailable.</p>;
  return (
    <MapImageGrid
      title="GOES-19 Northeast"
      sourceUrl={GOES19_NE_GEOCOLOR_DEF.url}
      images={satelliteImages}
      refreshNote="GOES-19 · ~5 min refresh"
    />
  );
}

function LightningPanel({ data }: { data: MapsSectionProps['data'] }) {
  const goesExtraGroup = groupOfficialMapsBundle(data.officialMaps, { omitSourceKeys: [] }).sources.find(
    (g) => g.key === 'noaa-star',
  );
  const goesExtraCards = goesExtraGroup?.cards ?? [];
  const glm = data.goesGlm;
  if (!glm && !goesExtraCards.length) return <p className="text-sm text-ink-2">Lightning products unavailable.</p>;
  return (
    <div className="space-y-3">
      {glm ? (
        <figure className="space-y-1">
          <figcaption className="text-xs font-bold">{glm.label}</figcaption>
          <MapRemoteImage src={glm.url} alt={glm.label} expectedOk />
          <ImageCaption label={glm.validTimeLabel} href={glm.url} prefix="Valid" />
        </figure>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2">
        {goesExtraCards.map((card) => (
          <OfficialMapDropdownCard key={card.product.id} card={card} />
        ))}
      </div>
    </div>
  );
}

function OutlooksPanel({ data, place }: MapsSectionProps) {
  const alertBundle = data.alerts.status === 'ok' && data.alerts.data ? data.alerts.data : null;
  const spcOutlookLinks = data.outlooks.filter((link) => outlookOrgToSourceKey(link.org) === 'spc');
  return (
    <div className="space-y-4">
      <div className="panel panel-cream space-y-3 p-3">
        <p className="text-xs font-bold uppercase tracking-wide text-ink-2">Active alerts</p>
        {data.alerts.status === 'error' ? (
          <SourceErrorNote label="NWS active alerts" href={data.alerts.sourceUrl ?? ALERTS_DEF.url} />
        ) : null}
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {(alertBundle?.alerts ?? []).slice(0, 8).map((row) => (
            <li key={row.id}>
              <span className="font-bold">{row.event}</span>
              {formatValid(row) ? <span className="block text-caption text-ink-2">Valid {formatValid(row)}</span> : null}
            </li>
          ))}
        </ul>
        <SourceReceipt org={ALERTS_DEF.org} product="Active alerts" at={data.alerts.issuedAt} href={data.alerts.sourceUrl ?? ALERTS_DEF.url} />
        {place && alertBundle ? (
          <MountainWeatherPlacesMap pins={data.pins ?? []} alertMap={alertBundle} focus={{ lat: place.lat, lng: place.lng, zoom: 9 }} />
        ) : (
          <Link href={WEATHER_INTERACTIVE_MAP_HREF} className="text-sm font-bold underline">
            Weather map ›
          </Link>
        )}
        <a href={NWS_ALERTS_MAP_URL} className="block text-sm font-bold underline" target="_blank" rel="noopener noreferrer">
          National warnings map ›
        </a>
      </div>
      <OfficialMapsPanel
        bundle={data.officialMaps}
        failedNote={!place}
        omitSourceKeys={['noaa-star']}
        outlookLinks={data.outlooks}
      />
      <div className="space-y-3">
        <MapOutlookLinks links={spcOutlookLinks} />
        <div className="grid gap-4 sm:grid-cols-3">
          {data.spcImages.map((img) => (
            <figure key={img.id} className="space-y-1">
              <figcaption className="text-xs font-bold">{img.label}</figcaption>
              <MapRemoteImage src={img.url} alt={img.label} expectedOk={img.httpOk} />
              <ImageCaption label={img.validTimeLabel} href={img.pageUrl} prefix="Issued" />
            </figure>
          ))}
        </div>
        <SourceReceipt org={SPC_CONVECTIVE_OUTLOOK_DEF.org} product="Convective outlooks" href={SPC_CONVECTIVE_OUTLOOK_DEF.url} />
      </div>
    </div>
  );
}

export function RadarUnifiedViewer({ data, place }: MapsSectionProps) {
  const radar = <RadarPanel data={data} place={place} />;
  const satellite = <SatellitePanel data={data} />;
  const lightning = <LightningPanel data={data} />;
  const outlooks = <OutlooksPanel data={data} place={place} />;
  return <RadarViewerCard radar={radar} satellite={satellite} lightning={lightning} outlooks={outlooks} />;
}