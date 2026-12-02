import PageWrapper from '@/components/ui/PageWrapper';
import { PageHero } from '@/components/hub/PageHero';
import { Switcher } from '@/components/hub/Switcher';
import { FishingSourcesPanel } from '@/components/sources/FishingSourcesPanel';
import { MapsSourcesPanel } from '@/components/sources/MapsSourcesPanel';
import { PeakFinderSourcesPanel } from '@/components/sources/PeakFinderSourcesPanel';
import { WeatherSourcesPanel } from '@/components/sources/WeatherSourcesPanel';
import { SOURCE_TABS, sourceTabOf } from '@/lib/sources-tabs';

export const metadata = { title: 'Sources' };

/** Where every number, map layer and peak on Bannquet comes from, one tab per part of the site. */
export default async function SourcesPage({ searchParams }: { searchParams: Promise<{ tab?: string | string[] }> }) {
  const tab = sourceTabOf((await searchParams).tab);
  return (
    <PageWrapper>
      <PageHero eyebrow="Bannquet" title="Sources" />
      <div className="mx-auto max-w-3xl space-y-4 px-4 pb-12 pt-4">
        <Switcher
          label="Sources"
          value={tab}
          items={SOURCE_TABS.map((t) => ({ id: t.id, label: t.label, href: `/sources?tab=${t.id}` }))}
        />
        {tab === 'weather' ? <WeatherSourcesPanel /> : null}
        {tab === 'fishing' ? <FishingSourcesPanel /> : null}
        {tab === 'maps' ? <MapsSourcesPanel /> : null}
        {tab === 'peak-finder' ? <PeakFinderSourcesPanel /> : null}
      </div>
    </PageWrapper>
  );
}
