import type { ReactNode } from 'react';
import { CollapsibleSection } from '@/components/mountain-weather/CollapsibleSection';
import { PageSourcesSection } from '@/components/mountain-weather/PageSourcesSection';
import type { PageSourceTab, PageSources } from '@/lib/mountain-weather/page-sources';

function BentoTile({ id, children, className = '' }: { id?: string; children: ReactNode; className?: string }) {
  return (
    <div id={id} className={`panel min-w-0 p-3 sm:p-4 ${className}`}>
      {children}
    </div>
  );
}

export function MoreTabBento({
  sunMoon,
  facts,
  nearbyPeaks,
  airQuality,
  landAccess,
  sources,
  sourcesTabHref,
  sourceNotes,
}: {
  sunMoon: ReactNode;
  facts: ReactNode;
  nearbyPeaks: ReactNode;
  airQuality: ReactNode;
  landAccess: ReactNode;
  sources: PageSources;
  sourcesTabHref: (tab: PageSourceTab) => string;
  sourceNotes: string[];
}) {
  const activeRows = sources.rows.filter((r) => r.status !== 'empty').length;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-2">
        <BentoTile id="sun-moon">{sunMoon}</BentoTile>
        <BentoTile>{facts}</BentoTile>
        {nearbyPeaks ? <BentoTile className="md:col-span-2">{nearbyPeaks}</BentoTile> : null}
        <BentoTile>{airQuality}</BentoTile>
        <BentoTile>{landAccess}</BentoTile>
      </div>
      <CollapsibleSection
        title={`Sources · ${activeRows} active`}
        subtitle="Every feed this page reads"
        defaultOpen={false}
      >
        <PageSourcesSection sources={sources} tabHref={sourcesTabHref} compact />
        {sourceNotes.length ? (
          <ul className="mt-3 list-disc space-y-1 pl-5 text-caption text-ink-2">
            {sourceNotes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        ) : null}
      </CollapsibleSection>
    </div>
  );
}