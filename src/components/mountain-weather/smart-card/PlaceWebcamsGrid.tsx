import { WebcamEmbedContent } from '@/components/weather/WebcamEmbedContent';
import type { PlaceWebcamLive } from '@/lib/mountain-weather/read-place-live';
import { webcamPagePath } from '@/lib/mountain-weather/webcams';

/** Compact thumbnail grid of place webcams for the Now tab. */
export function PlaceWebcamsGrid({ webcams }: { webcams: PlaceWebcamLive[] }) {
  if (webcams.length === 0) return null;
  return (
    <section className="panel p-3 sm:p-4">
      <h3 className="font-heading text-meta font-bold uppercase tracking-wide text-ink-2">Webcams</h3>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2">
        {webcams.map((row) => (
          <li key={row.webcam.id} className="tile overflow-hidden p-0">
            <a href={webcamPagePath(row.webcam.id)} className="block no-underline">
              <div className="aspect-video bg-surface-gray">
                <WebcamEmbedContent webcam={row.webcam} media={row.media} />
              </div>
              <p className="px-2 py-2 text-sm font-bold">{row.webcam.name}</p>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}