import { MapHubFind } from '@/components/map/MapHubFind';
import PageWrapper from '@/components/ui/PageWrapper';
import { PageHero } from '@/components/hub/PageHero';
import { Button } from '@/components/hub/Button';
import { MAP_TYPES } from '@/lib/maps/map-types';
import { Icon } from '@/components/icons/Icon';
import { iconForHref } from '@/lib/icons/page-icons';

export const metadata = { title: 'Map' };

export default function MapHubPage() {
  return (
    <PageWrapper className="hub">
      <PageHero
        title="Map"
        subtitle="Pick a map — community posts and tracks, live weather, fishing layers, or backcountry trails."
      />
      <MapHubFind />
      <nav
        aria-label="Choose a map"
        className="mx-auto grid max-w-3xl gap-3 px-4 pb-12 pt-2 sm:grid-cols-2"
      >
        {MAP_TYPES.map((type) => (
          <Button
            key={type.id}
            href={type.href}
            kind="brown"
            size="full"
            className="!min-h-[5.5rem] !justify-start gap-4 !py-4 !text-left"
          >
            <Icon name={iconForHref(type.href) ?? 'map'} className="h-9 w-9 shrink-0" />
            <span className="flex min-w-0 flex-col items-start gap-1">
              <span className="text-base font-bold uppercase tracking-wide">{type.label}</span>
              <span className="text-caption font-normal normal-case text-surface-cream">{type.blurb}</span>
            </span>
          </Button>
        ))}
      </nav>
    </PageWrapper>
  );
}