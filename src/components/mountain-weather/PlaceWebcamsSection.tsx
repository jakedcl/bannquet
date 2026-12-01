import { CollapsibleSection } from '@/components/mountain-weather/CollapsibleSection';
import { SourceErrorNote } from '@/components/mountain-weather/SourceErrorNote';
import { SourceReceipt } from '@/components/mountain-weather/kit';
import { ASRC_WHITEFACE_TIMELAPSE_DEF } from '@/lib/mountain-weather/readers/asrc-whiteface-timelapse';
import type { AscrWhitefaceTimelapse } from '@/lib/mountain-weather/readers/asrc-whiteface-timelapse';
import type { SourceResult } from '@/lib/mountain-weather/source-types';
import type { PlaceWebcamLive } from '@/lib/mountain-weather/read-place-live';
import { webcamKindLabel } from '@/lib/mountain-weather/webcam-display';
import { webcamPagePath } from '@/lib/mountain-weather/webcams';

function TimelapseEmbed({ result }: { result: SourceResult<AscrWhitefaceTimelapse> }) {
  const def = ASRC_WHITEFACE_TIMELAPSE_DEF;
  if (result.status === 'error' || !result.data) {
    return <SourceErrorNote label="Whiteface timelapse" href={result.sourceUrl ?? def.url} />;
  }
  return (
    <>
      <video className="max-h-72 w-full well bg-black" controls playsInline preload="metadata" src={result.data.mp4Url}>
        Timelapse MP4
      </video>
      <p className="text-xs text-ink-2">
        Summit cam timelapse from {def.org}.{' '}
        <a href={result.data.dashboardUrl} className="font-bold underline" target="_blank" rel="noopener noreferrer">
          ASRC Whiteface dashboard
        </a>
      </p>
      <SourceReceipt
        org={def.org}
        product="Whiteface summit timelapse"
        at={result.issuedAt}
        verb="updated"
        status={result.status}
        expectedEveryHours={def.expectedEveryHours}
        href={result.sourceUrl}
      />
    </>
  );
}

function WebcamCard({ row }: { row: PlaceWebcamLive }) {
  const { webcam, media } = row;
  return (
    <CollapsibleSection
      title={webcam.name}
      subtitle={`${webcamKindLabel(webcam.kind)} · ${webcam.operator}${webcam.hostCredit ? ` · ${webcam.hostCredit}` : ''}`}
      defaultOpen
    >
      <p className="text-sm text-ink-2">{webcam.about}</p>
      {webcam.presentation === 'embed-mp4' && media ? (
        <div className="mt-3">
          <TimelapseEmbed result={media} />
        </div>
      ) : null}
      {webcam.presentation === 'link' ? (
        <p className="mt-3 text-sm">
          <a href={webcam.viewUrl} target="_blank" rel="noopener noreferrer" className="font-bold underline">
            Open on {webcam.operator}&apos;s site
          </a>
        </p>
      ) : null}
      <p className="mt-3 text-sm">
        <a href={webcamPagePath(webcam.id)} className="font-bold underline">
          About this webcam ›
        </a>
      </p>
    </CollapsibleSection>
  );
}

/** Live tab: webcams linked to this place. */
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