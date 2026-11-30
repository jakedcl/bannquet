import { Card } from '@/components/hub/Card';
import { ListGroup, ListRow } from '@/components/hub/ListRow';
import { PEAK_FINDER_LINK } from '@/lib/sections';

/** A way from the peaks pages to Peak Finder, the camera tool that names the peaks you can see. */
export function PeakFinderLink({ subtitle = 'Point your phone at the skyline to name the peaks' }: { subtitle?: string }) {
  return (
    <Card padded={false}>
      <ListGroup bare>
        <ListRow href={PEAK_FINDER_LINK.href} title={PEAK_FINDER_LINK.label} subtitle={subtitle} />
      </ListGroup>
    </Card>
  );
}
