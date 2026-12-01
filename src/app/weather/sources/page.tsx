import Link from 'next/link';
import PageWrapper from '@/components/ui/PageWrapper';
import { PageHero } from '@/components/hub/PageHero';
import { CollapsibleSection } from '@/components/mountain-weather/CollapsibleSection';
import { sourceCatalog } from '@/lib/mountain-weather/source-catalog';
import { weatherCredits } from '@/lib/mountain-weather/weather-credits';

export const metadata = { title: 'Sources and credits' };

function kindLabel(kind: 'measured' | 'manual') {
  return kind === 'measured' ? 'Measured' : 'Manual';
}

/** Every feed mountain weather reads, who runs it, how often it updates, and operator credits. */
export default function MountainWeatherSourcesPage() {
  const { rows, stationCount, notes } = sourceCatalog();
  const { stations, webcams } = weatherCredits();
  const tabs = [...new Set(rows.map((row) => row.tab))];
  return (
    <PageWrapper>
      <PageHero eyebrow="Mountain weather" title="Sources and credits" />
      <div className="mx-auto max-w-3xl space-y-4 px-4 pb-12 pt-4">
        <p className="text-meta text-ink-2">
          Everything on mountain weather comes from these feeds, all from government or university sources. For whether
          each is working right now for a place, open that place&rsquo;s More tab: &ldquo;Sources for this page&rdquo;
          shows a live dot and the age of every source.
        </p>
        <p className="text-meta text-ink-2">
          Each reading or image is also credited to the operator that owns the instrument or camera. When Bannquet reads a
          public relay, the relay is shown as the route, not the source.
        </p>
        {tabs.map((tab) => (
          <CollapsibleSection key={tab} title={`${tab} tab`} subtitle={`${rows.filter((r) => r.tab === tab).length} feeds`} defaultOpen={tab !== 'Other'}>
            <ul className="ui-list">
              {rows.filter((r) => r.tab === tab).map((row) => (
                <li key={row.id}>
                  <a href={row.url.replace(/\{[^}]+\}/g, '')} target="_blank" rel="noopener noreferrer" className="ui-row-press flex min-h-12 items-center gap-2.5 py-2 no-underline">
                    <span className="min-w-0 flex-1">
                      <span className="block text-meta font-bold [overflow-wrap:anywhere]">{row.name}</span>
                      <span className="block text-caption text-ink-2">{row.org} · {row.every} · {row.terms}</span>
                    </span>
                    <span aria-hidden="true" className="text-brown-light">›</span>
                  </a>
                </li>
              ))}
            </ul>
          </CollapsibleSection>
        ))}
        <p className="text-caption text-ink-2">
          Plus {stationCount} National Weather Service weather stations (airports, mountain sensors and mesonets) matched to places by distance and elevation.
        </p>
        <CollapsibleSection title="How Bannquet reads them" subtitle="Things worth knowing" defaultOpen={false}>
          <ul className="list-disc space-y-1.5 pl-5 text-meta text-ink-2">
            {notes.map((note) => <li key={note}>{note}</li>)}
          </ul>
        </CollapsibleSection>
        <CollapsibleSection
          anchorId="weather-station-credits"
          title="Weather stations"
          subtitle={`${stations.length} operators`}
          defaultOpen={false}
        >
          <ul className="ui-list">
            {stations.map((row) => (
              <li key={row.id} className="border-b border-line py-3">
                <a href={row.href} target="_blank" rel="noopener noreferrer" className="font-bold underline">
                  {row.operator}
                </a>
                <p className="text-caption text-ink-2">
                  {kindLabel(row.kind)}
                  {row.route ? ` · via ${row.route}` : ''}
                </p>
                <p className="text-meta text-ink-2">{row.about}</p>
              </li>
            ))}
          </ul>
        </CollapsibleSection>
        <CollapsibleSection
          anchorId="webcam-credits"
          title="Webcams"
          subtitle={`${webcams.length} operators`}
          defaultOpen={false}
        >
          <p className="text-caption text-ink-2">
            See also the <Link href="/weather/webcams" className="font-bold underline">webcam index</Link>.
          </p>
          <ul className="ui-list mt-2">
            {webcams.map((row) => (
              <li key={row.id} className="border-b border-line py-3">
                <a href={row.href} target="_blank" rel="noopener noreferrer" className="font-bold underline">
                  {row.operator}
                </a>
                <p className="text-caption text-ink-2">
                  {kindLabel(row.kind)}
                  {row.route ? ` · via ${row.route}` : ''}
                </p>
                <p className="text-meta text-ink-2">{row.about}</p>
              </li>
            ))}
          </ul>
        </CollapsibleSection>
        <p className="text-caption text-ink-2">
          NWS and IEM are relays for many federal and observer stations; the operator above is still named on each station
          page.
        </p>
      </div>
    </PageWrapper>
  );
}