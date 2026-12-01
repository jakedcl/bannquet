import Link from 'next/link';
import { Card } from '@/components/hub/Card';
import { Tag } from '@/components/hub/Button';
import { webcamKindLabel } from '@/lib/mountain-weather/webcam-display';
import { webcams, webcamPagePath, webcamTermsLabel } from '@/lib/mountain-weather/webcams';

export function WebcamsList() {
  const rows = [...webcams()].sort((a, b) => a.name.localeCompare(b.name));
  return (
    <Card title={`All webcams (${rows.length})`}>
      <p className="mb-3 text-sm text-ink-2">
        Cameras are not weather stations. Each one is named for what it shows and who operates it. Most link out; a few
        embed where the operator allows it.
      </p>
      <ul className="divide-y divide-hairline text-sm">
        {rows.map((webcam) => (
          <li key={webcam.id} className="py-3 first:pt-0 last:pb-0">
            <p className="flex flex-wrap items-center gap-2">
              <Link href={webcamPagePath(webcam.id)} className="font-bold underline">
                {webcam.name}
              </Link>
              <Tag kind="outline">{webcamKindLabel(webcam.kind)}</Tag>
              <span className="text-caption text-ink-2">
                {webcam.operator}
                {webcam.hostCredit ? ` · ${webcam.hostCredit}` : ''}
              </span>
            </p>
            <p className="mt-1 text-caption text-ink-2">
              {webcam.state}
              {webcam.elevationFt !== null ? ` · ${webcam.elevationFt.toLocaleString('en-US')} ft` : ''}
              {' · '}
              {webcam.presentation === 'embed-mp4' ? 'Embedded here' : 'Link only'}
              {' · '}
              {webcamTermsLabel(webcam.terms)}
            </p>
          </li>
        ))}
      </ul>
    </Card>
  );
}