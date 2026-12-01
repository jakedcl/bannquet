import Link from 'next/link';
import PageWrapper from '@/components/ui/PageWrapper';
import { PageHero } from '@/components/hub/PageHero';
import { weatherCredits } from '@/lib/mountain-weather/weather-credits';

export const metadata = { title: 'Credits' };

function kindLabel(kind: 'measured' | 'manual') {
  return kind === 'measured' ? 'Measured' : 'Manual';
}

export default function WeatherCreditsPage() {
  const { stations, webcams } = weatherCredits();
  return (
    <PageWrapper>
      <PageHero eyebrow="Mountain weather" title="Credits" />
      <div className="mx-auto max-w-3xl space-y-6 px-4 pb-12 pt-4">
        <p className="text-meta text-ink-2">
          Each reading or image is credited to the operator that owns the instrument or camera. When Bannquet reads a
          public relay, the relay is shown as the route, not the source.
        </p>
        <section>
          <h2 className="text-subtitle font-bold">Weather stations</h2>
          <ul className="ui-list mt-2">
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
        </section>
        <section>
          <h2 className="text-subtitle font-bold">Webcams</h2>
          <p className="text-caption text-ink-2">See also the <Link href="/weather/webcams" className="font-bold underline">webcam index</Link>.</p>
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
        </section>
        <p className="text-caption text-ink-2">
          NWS and IEM are relays for many federal and observer stations; the operator above is still named on each
          station page. Feed-level detail lives on the{' '}
          <Link href="/weather/sources" className="font-bold underline">Sources</Link> page.
        </p>
      </div>
    </PageWrapper>
  );
}