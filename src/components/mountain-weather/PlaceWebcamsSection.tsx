import { CollapsibleSection } from '@/components/mountain-weather/CollapsibleSection';
import { WebcamEmbedContent } from '@/components/weather/WebcamEmbedContent';
import type { PlaceWebcamLive } from '@/lib/mountain-weather/read-place-live';
import { webcamKindLabel } from '@/lib/mountain-weather/webcam-display';
import { webcamPagePath } from '@/lib/mountain-weather/webcams';

function WebcamCard({ row }: { row: PlaceWebcamLive }) {
  const { webcam, media } = row;
  const embedded = webcam.presentation !== 'link';
  return (
    <CollapsibleSection
      title={webcam.name}
      subtitle={`${webcamKindLabel(webcam.kind)} · ${webcam.operator}${webcam.hostCredit ? ` · ${webcam.hostCredit}` : ''}`}
      defaultOpen
    >
      <p className="text-sm text-ink-2">{webcam.about}</p>
      {embedded ? (
        <div className="mt-3">
          <WebcamEmbedContent webcam={webcam} media={media} />
        </div>
      ) : null}
      {webcam.presentation === 'link' ? (
        <p className="mt-3 text-sm">
          <a href={webcam.viewUrl} target="_blank" rel="noopener noreferrer" className="font-bold underline">
            Open on {webcam.operator}&apos;s site
          </a>
        </p>
      ) : (
        <p className="mt-3 text-sm">
          <a href={webcam.viewUrl} target="_blank" rel="noopener noreferrer" className="font-bold underline">
            Full camera page on {webcam.operator}&apos;s site
          </a>
        </p>
      )}
      <p className="mt-3 text-sm">
        <a href={webcamPagePath(webcam.id)} className="font-bold underline">
          About this webcam ›
        </a>
      </p>
    </CollapsibleSection>
  );
}

/** Now tab: webcams linked to this place (down embeds are omitted in readPlaceLive). */
export function PlaceWebcamsSection({ webcams }: { webcams: PlaceWebcamLive[] }) {
  if (webcams.length === 0) return null;
  return (
    <>
      {webcams.map((row) => (
        <WebcamCard key={row.webcam.id} row={row} />
      ))}
    </>
  );
}