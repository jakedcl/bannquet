import Link from 'next/link';
import { Card } from '@/components/hub/Card';
import { buttonClass } from '@/components/hub/Button';
import { HubPage } from '@/components/hub/Page';

export default function NotFound() {
  return (
    <div className="page-frame mt-[var(--bar-h)] min-h-[calc(100dvh-var(--bar-h))]">
      <HubPage title="Page not found" width="3xl">
        <Card>
          <p className="t-body">That page is not here. It may have moved, or the link may be mistyped.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/" className={buttonClass('yellow', 'md')}>Go to Conditions</Link>
            <Link href="/map" className={buttonClass('gray', 'md')}>Open the map</Link>
            <Link href="/explore" className={buttonClass('gray', 'md')}>Search everything</Link>
          </div>
        </Card>
      </HubPage>
    </div>
  );
}
