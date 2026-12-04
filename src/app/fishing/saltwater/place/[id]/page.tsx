import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Card } from '@/components/hub/Card';
import PageWrapper from '@/components/ui/PageWrapper';
import { ShoreMapFrame } from '@/components/fishing/ShoreMapFrame';
import { loadSaltwaterPlacesPayload } from '@/lib/fishing/saltwater-places-load';
import {
  jurisdictionForPlace,
  officialConsumptionLinks,
  officialSaltwaterRulesLinks,
} from '@/lib/fishing/saltwater-jurisdiction';
import { nearestTideLink } from '@/lib/fishing/saltwater-tide-link';
import { placeFromCatalog } from '@/lib/fishing/saltwater-place';
import { HubPage } from '@/components/hub/Page';
import { PageMapPreview } from '@/components/map/PageMapPreview';
import { fishingPreviewPins } from '@/lib/maps/page-preview';

export const dynamic = 'force-dynamic';

export default async function CoastalPlacePage({ params }: { params: Promise<{ id: string }> }) {
  const id = decodeURIComponent((await params).id);
  const payload = await loadSaltwaterPlacesPayload('all');
  const row = payload.rows.find((item) => item.id === id);
  if (!row) notFound();

  const tide = row.tide ?? nearestTideLink(row.lat, row.lon);
  const stationId = tide.station ?? tide.href.split('station=').pop() ?? '';
  const place = placeFromCatalog(stationId);
  const jurisdiction = place ? jurisdictionForPlace(place) : 'other';

  return (
    <PageWrapper leaf={row.name}>
      <HubPage title={row.name} eyebrow="Saltwater" subtitle={row.status ?? row.kind} width="3xl">
        <Card>
          <p className="text-sm">
            {row.kind}
            {' · '}
            {row.stateLabel}
          </p>
          <p className="mt-2 text-sm">
            Conditions at{' '}
            <Link href={row.conditionsHref} className="font-bold underline">
              {tide.label}
            </Link>
          </p>
          <div className="well mt-4 bg-white">
            <ShoreMapFrame lat={row.lat} lon={row.lon} name={row.name} />
          </div>
        </Card>
        <PageMapPreview
          mapId="fishing"
          lat={row.lat}
          lng={row.lon}
          label={row.name}
          pins={fishingPreviewPins(row.lat, row.lon)}
        />
        <Card title="Official sources">
          <p className="text-sm">
            <a href={row.sourceHref} target="_blank" rel="noopener noreferrer" className="font-bold underline">
              {row.sourceName}
            </a>
          </p>
          {row.linkOnly ? (
            <p className="mt-3 text-sm text-ink-2">Link only — no seasons, limits, or advisory text copied onto this page.</p>
          ) : null}
          <ul className="mt-3 space-y-2 text-sm">
            {officialSaltwaterRulesLinks(jurisdiction).map((link) => (
              <li key={link.href}>
                <a href={link.href} target="_blank" rel="noopener noreferrer" className="underline">
                  {link.label}
                </a>
              </li>
            ))}
            {officialConsumptionLinks(jurisdiction).map((link) => (
              <li key={link.href}>
                <a href={link.href} target="_blank" rel="noopener noreferrer" className="underline">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </Card>
      </HubPage>
    </PageWrapper>
  );
}