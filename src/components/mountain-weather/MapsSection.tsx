import Link from 'next/link';
import { WEATHER_INTERACTIVE_MAP_HREF } from '@/lib/maps/map-types';
import { CollapsibleSection } from '@/components/mountain-weather/CollapsibleSection';
import { MapOutlookLinks } from '@/components/mountain-weather/MapOutlookLinks';
import { SourceErrorNote } from '@/components/mountain-weather/SourceErrorNote';
import { ImageCaption, SourceReceipt } from '@/components/mountain-weather/kit';
import { MapImageGrid } from '@/components/mountain-weather/MapImageGrid';
import { MapRemoteImage } from '@/components/mountain-weather/MapRemoteImage';
import { MountainWeatherPlacesMap } from '@/components/mountain-weather/MountainWeatherPlacesMapLazy';
import { OfficialMapDropdownCard } from '@/components/mountain-weather/OfficialMapDropdownCard';
import { OfficialMapsPanel } from '@/components/mountain-weather/OfficialMapsPanel';
import type { MapsSectionProps } from '@/lib/mountain-weather/map-types';
import { groupOfficialMapsBundle, outlookOrgToSourceKey } from '@/lib/mountain-weather/official-maps/source-groups';
import { NWS_ALERTS_MAP_URL } from '@/lib/mountain-weather/read-place-maps';
import { NWS_RIDGE_NE_MOSAIC_DEF } from '@/lib/mountain-weather/readers/nws-ridge-radar';
import { GOES19_NE_GEOCOLOR_DEF } from '@/lib/mountain-weather/readers/goes-19-ne';
import { radarSiteLabel, nwsRidgeLoopUrl } from '@/lib/mountain-weather/radar-sites';
import { NWS_ALERTS_ACTIVE_NE_DEF as ALERTS_DEF } from '@/lib/mountain-weather/readers/nws-alerts-active-ne';
import { SPC_CONVECTIVE_OUTLOOK_DEF } from '@/lib/mountain-weather/readers/spc-convective-outlook';
import { WinterStormImpactsMapCard } from '@/components/conditions/WinterStormImpactsMapCard';

const NWS_RIDGE_HEADING = 'NWS RIDGE';
const GOES_HEADING = 'NOAA STAR (GOES-19)';
const SPC_HEADING = 'Storm Prediction Center';

function formatValid(summary: { effective: string | null; expires: string | null; onset: string | null; ends: string | null }) {
  const from = summary.effective ?? summary.onset;
  const to = summary.expires ?? summary.ends;
  if (from && to) return `${from} – ${to}`;
  if (from) return `from ${from}`;
  if (to) return `until ${to}`;
  return null;
}

function NwsActiveAlertsBlock({
  data,
  place,
  alertBundle,
}: {
  data: MapsSectionProps['data'];
  place: MapsSectionProps['place'];
  alertBundle: NonNullable<MapsSectionProps['data']['alerts']['data']> | null;
}) {
  return (
    <div className="panel panel-cream space-y-3 p-4">
      <p className="text-xs font-bold uppercase tracking-wide text-ink-2">Active alerts</p>
      <p className="text-xs text-ink-2">
        {alertBundle?.alerts.length ?? 0} in NY, VT, NH and ME{' '}
        {place ? `· ${alertBundle?.mapGeoJson.features.length ?? 0} shaded on the places map below` : ''}
      </p>
      {data.alerts.status === 'error' ? (
        <SourceErrorNote label="NWS active alerts" href={data.alerts.sourceUrl ?? ALERTS_DEF.url} />
      ) : null}
      {alertBundle && alertBundle.alerts.length === 0 ? (
        <p className="text-sm">No active alerts in NY, VT, NH, or ME right now.</p>
      ) : null}
      <ul className="list-disc space-y-1 pl-5 text-sm">
        {(alertBundle?.alerts ?? []).slice(0, place ? 6 : 20).map((row) => (
          <li key={row.id}>
            <span className="font-bold">{row.event}</span>
            {row.severity ? ` (${row.severity})` : ''}
            {row.headline ? ` — ${row.headline}` : ''}
            {formatValid(row) ? <span className="block text-xs text-ink-2">Valid {formatValid(row)}</span> : null}
          </li>
        ))}
      </ul>
      <SourceReceipt
        org={ALERTS_DEF.org}
        product="Active alerts"
        at={data.alerts.issuedAt}
        verb="checked"
        status={data.alerts.status}
        href={data.alerts.sourceUrl ?? ALERTS_DEF.url}
        extra={
          <a href={NWS_ALERTS_MAP_URL} className="font-bold underline" target="_blank" rel="noopener noreferrer">
            National warnings map ›
          </a>
        }
      />

      {place ? (
        <>
          <h4 className="text-sm font-bold uppercase tracking-wide">Places and alerts map</h4>
          <MountainWeatherPlacesMap
            pins={data.pins ?? []}
            alertMap={alertBundle}
            focus={{ lat: place.lat, lng: place.lng, zoom: 9 }}
          />
        </>
      ) : (
        <p className="text-sm">
          <Link href={WEATHER_INTERACTIVE_MAP_HREF} className="font-bold underline">
            See alerts and places on the Weather map ›
          </Link>
        </p>
      )}
    </div>
  );
}

export function MapsSection({ data, place }: MapsSectionProps) {
  const radarImages = [data.radarMosaic, data.radarSite].filter((img): img is NonNullable<typeof data.radarMosaic> => Boolean(img));

  const satelliteImages = [data.goesColor, data.goesGlm].filter(
    (img): img is NonNullable<typeof data.goesColor> => Boolean(img),
  );

  const goesExtraGroup = groupOfficialMapsBundle(data.officialMaps, { omitSourceKeys: [] }).sources.find(
    (g) => g.key === 'noaa-star',
  );
  const goesExtraCards = goesExtraGroup?.cards ?? [];

  const alertBundle = data.alerts.status === 'ok' && data.alerts.data ? data.alerts.data : null;
  const spcOutlookLinks = data.outlooks.filter((link) => outlookOrgToSourceKey(link.org) === 'spc');

  return (
    <CollapsibleSection title="Radar" subtitle="Radar, satellite, lightning, alerts and outlooks, from government sources">
      <WinterStormImpactsMapCard showRadarToggle={!place} />

      <section className="space-y-3">
        <h3 className="text-sm font-bold uppercase tracking-wide">{NWS_RIDGE_HEADING}</h3>
        {place ? (
          <p className="text-sm text-ink-2">
            These are the same maps as the{' '}
            <Link href="/weather/radar" className="font-bold underline">
              Radar page
            </Link>
            , with this place&apos;s nearest radar site.
          </p>
        ) : null}
        {place && data.radarSiteId ? (
          <p className="text-sm text-ink-2">
            Nearest radar: {radarSiteLabel(data.radarSiteId)} (WSR-88D) ·{' '}
            <a href={nwsRidgeLoopUrl(data.radarSiteId)} className="font-bold underline" target="_blank" rel="noopener noreferrer">
              Full-size loop ›
            </a>
          </p>
        ) : null}

        <MapImageGrid
          title="Northeast mosaic and nearest site"
          sourceUrl={NWS_RIDGE_NE_MOSAIC_DEF.url}
          images={radarImages}
          refreshNote="Radar loops (RIDGE), refreshed about every 5 minutes"
        />
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-bold uppercase tracking-wide">{GOES_HEADING}</h3>
        <MapImageGrid
          title="Satellite and lightning"
          sourceUrl={GOES19_NE_GEOCOLOR_DEF.url}
          images={satelliteImages}
          refreshNote="GOES-19 Northeast sector, refreshed about every 5 minutes"
        />
        {goesExtraCards.length ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {goesExtraCards.map((card) => (
              <OfficialMapDropdownCard key={card.product.id} card={card} />
            ))}
          </div>
        ) : null}
      </section>

      <OfficialMapsPanel
        bundle={data.officialMaps}
        failedNote={!place}
        omitSourceKeys={['noaa-star']}
        outlookLinks={data.outlooks}
        sourceExtras={{
          'nws-national': <NwsActiveAlertsBlock data={data} place={place} alertBundle={alertBundle} />,
        }}
      />

      <section className="panel panel-cream space-y-3 p-4">
        <h3 className="text-sm font-bold uppercase tracking-wide">{SPC_HEADING}</h3>
        <p className="text-xs text-ink-2">Official thunderstorm outlook maps.</p>
        <MapOutlookLinks links={spcOutlookLinks} />
        <div className="mt-3 grid gap-4 sm:grid-cols-3">
          {data.spcImages.map((img) => (
            <figure key={img.id} className="space-y-1">
              <figcaption className="text-xs font-bold">{img.label}</figcaption>
              <MapRemoteImage src={img.url} alt={img.label} expectedOk={img.httpOk} />
              <ImageCaption label={img.validTimeLabel} href={img.pageUrl} prefix="Issued" />
            </figure>
          ))}
        </div>
        <SourceReceipt org={SPC_CONVECTIVE_OUTLOOK_DEF.org} product="Convective outlooks" href={SPC_CONVECTIVE_OUTLOOK_DEF.url} linkLabel="Source page" />
        {data.spcImages.length === 0 ? (
          <p className="text-sm font-bold text-red-800">Storm outlook images could not be loaded.</p>
        ) : null}
      </section>
    </CollapsibleSection>
  );
}