import { MapHubFind } from '@/components/map/MapHubFind';
import PageWrapper from '@/components/ui/PageWrapper';
import { PageHero } from '@/components/hub/PageHero';
import { Button } from '@/components/hub/Button';
import { MapTypeSwitcher } from '@/components/map/MapTypeSwitcher';
import { MAP_TYPES } from '@/lib/maps/map-types';

export const metadata = { title: 'Map' };

export default function MapHubPage() {
  return (
    <PageWrapper className="hub">
      <PageHero
        title="Map"
        subtitle="Pick a map — community posts and tracks, live weather, fishing layers, or backcountry trails."
      />
      <MapHubFind />
      <div className="mx-auto max-w-3xl px-4 pt-2">
        <MapTypeSwitcher />
      </div>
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
            className="!min-h-[5.5rem] !flex-col !items-start !justify-center gap-1 !py-4 !text-left"
          >
            <span className="text-base font-bold uppercase tracking-wide">{type.label}</span>
            <span className="text-caption font-normal normal-case text-surface-cream">{type.blurb}</span>
          </Button>
        ))}
      </nav>
    </PageWrapper>
  );
}