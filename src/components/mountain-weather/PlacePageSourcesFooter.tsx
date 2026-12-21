import { FlatCollapsible } from '@/components/mountain-weather/FlatCollapsible';
import { PageSourcesSection } from '@/components/mountain-weather/PageSourcesSection';
import type { PageSourceTab, PageSources } from '@/lib/mountain-weather/page-sources';

export function PlacePageSourcesFooter({
  sources,
  tabHref,
}: {
  sources: PageSources;
  tabHref: (tab: PageSourceTab) => string;
}) {
  const activeRows = sources.rows.filter((r) => r.status !== 'empty').length;
  return (
    <section className="panel scroll-mt-20">
      <FlatCollapsible
        title={`Sources · ${activeRows} active`}
        subtitle="Every feed this page reads"
        defaultOpen={false}
        className="[&>button]:border-t-0"
      >
        <PageSourcesSection sources={sources} tabHref={tabHref} compact />
      </FlatCollapsible>
    </section>
  );
}