import { Card } from '@/components/hub/Card';
import { ListGroup, ListRow } from '@/components/hub/ListRow';
import type { DerivedCatalogLink } from '@/lib/pin-derived-near';

function derivedSubtitle(link: DerivedCatalogLink): string {
  const kind = link.kind === 'peak' ? 'Challenge peak' : 'Weather place';
  return `${kind} (derived)`;
}

export function DerivedNearbyCard({ link }: { link: DerivedCatalogLink }) {
  return (
    <Card title="Nearby" padded={false}>
      <ListGroup bare>
        <ListRow href={link.href} title={link.name} subtitle={derivedSubtitle(link)} />
      </ListGroup>
    </Card>
  );
}

export function DerivedPeakLinksCard({ title, peaks }: { title: string; peaks: DerivedCatalogLink[] }) {
  if (peaks.length === 0) return null;
  return (
    <Card title={title} padded={false}>
      <p className="px-3.5 pt-2 text-sm text-ink-2">Within about 3 km (derived)</p>
      <ListGroup bare className="mt-1">
        {peaks.map((peak) => (
          <ListRow
            key={peak.href}
            href={peak.href}
            title={peak.name}
            subtitle="Challenge peak (derived)"
          />
        ))}
      </ListGroup>
    </Card>
  );
}

export function PeakCrossLinks({
  weatherPlace,
  sameMountain = false,
  mapHref,
}: {
  weatherPlace: Extract<DerivedCatalogLink, { kind: 'place' }> | null;
  /** True when the place is this very mountain, not just the nearest one. */
  sameMountain?: boolean;
  mapHref: string;
}) {
  if (!weatherPlace && !mapHref) return null;
  return (
    <Card title="Links" padded={false}>
      <ListGroup bare>
        {weatherPlace ? (
          <ListRow
            href={weatherPlace.href}
            title={`Weather · ${weatherPlace.name}`}
            subtitle={sameMountain ? 'This mountain\'s forecast, stations, snow and radar' : 'Nearest weather place within about 3 km (derived)'}
          />
        ) : null}
        <ListRow href={mapHref} title="Open on map" subtitle="Backcountry map at this summit" />
      </ListGroup>
    </Card>
  );
}