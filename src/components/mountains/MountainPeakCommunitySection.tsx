import Link from 'next/link';
import { Avatar } from '@/components/hub/Avatar';
import { Card } from '@/components/hub/Card';
import { Notice } from '@/components/hub/Notice';
import { PeakCheck } from '@/components/peaks/PeakCheck';
import { PeakFinderLink } from '@/components/peaks/PeakFinderLink';
import { getViewer } from '@/app/sign-in/actions';
import { allPeaks } from '@/lib/challenges';
import { mountainForPlaceId } from '@/lib/mountains';
import { viewerCanContribute } from '@/lib/membership';
import { listPeakVisitors, type PeakRow } from '@/lib/summits';
import { isDatabaseConfigured } from '@/db';
import { loadFailed } from '@/lib/load-error';

const LIST_LABELS: Record<string, string> = {
  cat3500: 'Catskill 3500',
  adk46: 'Adirondack 46',
  nh48: 'New Hampshire 48',
  vt4000: 'Vermont 4000',
  me4000: 'Maine 4000',
};

export async function MountainPeakCommunitySection({ placeId }: { placeId: string }) {
  const mountain = await mountainForPlaceId(placeId);
  const peakEntry = mountain?.peaks[0];
  if (!peakEntry) return null;
  const peak = (await allPeaks()).find((item) => item.slug === peakEntry.slug);
  if (!peak) return null;

  const viewer = await getViewer();
  const ready = isDatabaseConfigured();
  let error: string | null = ready ? null : 'The site database is not reachable, so who has been here cannot be loaded.';
  let people: PeakRow[] = [];
  if (ready) {
    try {
      people = await listPeakVisitors(peak.slug);
    } catch (err) {
      error = loadFailed('mountain peak section', err, 'Who has been here did not load. Try again in a minute.');
    }
  }

  const listLabel = LIST_LABELS[peakEntry.listId] ?? peakEntry.listName;
  const canMark = Boolean(!error && viewerCanContribute(viewer));
  const mine = (viewer && people.find((person) => person.userId === viewer.id)?.count) || 0;
  const visitors = [...people].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      <Card title="Peak check-off" bodyClassName="space-y-3">
        <p className="text-meta text-ink-2">
          {peak.elevationFt.toLocaleString('en-US')} ft · {listLabel}
        </p>
        {peak.note ? <Notice>{peak.note}</Notice> : null}
        {error ? <Notice tone="error">{error}</Notice> : null}
        {canMark ? (
          <div className="flex flex-wrap gap-2">
            <PeakCheck peakSlug={peak.slug} count={mine} />
          </div>
        ) : mine ? (
          <p className="text-meta font-bold">✓ In your peaks{mine > 1 ? ` ×${mine}` : ''}</p>
        ) : null}
        <PeakFinderLink subtitle="See this peak and the others around you through your phone camera" />
      </Card>
      <Card title="Who has been here">
        {visitors.length === 0 ? (
          <p className="text-meta text-ink-2">Nobody yet.</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {visitors.map((person) => {
              const body = (
                <>
                  <Avatar name={person.name} size={28} />
                  <span className="min-w-0 truncate text-meta">{person.name}</span>
                </>
              );
              return (
                <li key={person.userId} className="min-w-0">
                  {person.handle ? (
                    <Link href={`/user/${person.handle}`} className="tile flex min-h-11 max-w-full items-center gap-2 px-2.5 no-underline">
                      {body}
                    </Link>
                  ) : (
                    <span className="tile flex min-h-11 max-w-full items-center gap-2 px-2.5">{body}</span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </>
  );
}