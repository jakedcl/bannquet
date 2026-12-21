import { WebcamEmbedContent } from '@/components/weather/WebcamEmbedContent';
import type { PlaceWebcamLive } from '@/lib/mountain-weather/read-place-live';
import { webcamPagePath } from '@/lib/mountain-weather/webcams';

/** Compact horizontal strip of place webcams for the unified Live block. */
export function PlaceWebcamsGrid({ webcams }: { webcams: PlaceWebcamLive[] }) {
  if (webcams.length === 0) return null;
  return (
    <section className="border-b border-hairline pb-2.5">
      <h3 className="px-2.5 py-2 font-heading text-tag font-bold uppercase tracking-wide text-ink-2 sm:px-3">
        Webcams
      </h3>
      <div className="overflow-x-auto px-2.5 sm:px-3">
        <ul className="flex flex-nowrap gap-3 pb-1">
          {webcams.map((row) => (
            <li key={row.webcam.id} className="w-[min(44vw,11.5rem)] shrink-0">
              <a href={webcamPagePath(row.webcam.id)} className="block overflow-hidden rounded-control border border-hairline bg-page no-underline">
                <div className="aspect-video w-full bg-surface-gray">
                  <WebcamEmbedContent webcam={row.webcam} media={row.media} />
                </div>
                <p className="px-2 py-2 text-sm font-bold leading-snug text-ink">{row.webcam.name}</p>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}