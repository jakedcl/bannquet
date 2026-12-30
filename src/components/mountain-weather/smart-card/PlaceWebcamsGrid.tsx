import { RECEIPT_DOT, RECEIPT_WORD, freshnessOf, receiptState } from '@/components/mountain-weather/kit';
import { THUMB_CARD_CLASS, THUMB_MEDIA_CLASS, THUMB_TITLE_CLASS } from '@/components/mountain-weather/smart-card/ThumbGrid';
import { ThumbRow } from '@/components/mountain-weather/smart-card/ThumbRow';
import { CameraThumbPlaceholder } from '@/components/weather/CameraThumbStill';
import { WebcamPreviewPlayer } from '@/components/weather/WebcamPreviewPlayer';
import { LoopingTimelapse } from '@/components/weather/LoopingTimelapse';
import { WebcamRefreshingStill } from '@/components/weather/WebcamRefreshingStill';
import type { PlaceWebcamLive } from '@/lib/mountain-weather/read-place-live';
import { ASRC_WHITEFACE_TIMELAPSE_DEF } from '@/lib/mountain-weather/readers/asrc-whiteface-timelapse';
import { webcamUsesStillInsteadOfIframe } from '@/lib/mountain-weather/webcam-availability';
import { splitWebcamsByPicture, webcamCardStillUrl } from '@/lib/mountain-weather/webcam-preview';
import { webcamPagePath } from '@/lib/mountain-weather/webcams';

const FILL = 'block h-full w-full';

/** The picture only, always filling the 16:9 box. Credits, notes and on-demand players live on the webcam's own page. */
function WebcamThumbMedia({ row }: { row: PlaceWebcamLive }) {
  const { webcam, media } = row;
  const href = webcamPagePath(webcam.id);
  const data = media && media.status !== 'error' ? media.data : null;

  if (data && 'mp4Url' in data) {
    return (
      <a href={href} tabIndex={-1} className={FILL}>
        <LoopingTimelapse src={data.mp4Url} title={webcam.name} className={`${FILL} bg-black object-cover`} />
      </a>
    );
  }

  const lockedPlayer = row.availability != null && webcamUsesStillInsteadOfIframe(webcam, row.availability);
  if (webcam.presentation === 'embed-iframe' && webcam.embedUrl && !webcam.onDemand && !lockedPlayer) {
    return (
      <a href={href} tabIndex={-1} aria-hidden="true" className={FILL}>
        <WebcamPreviewPlayer title={webcam.name} src={webcam.embedUrl} />
      </a>
    );
  }

  const stillUrl = webcamCardStillUrl(webcam, row.availability?.previewUrl);
  let picture = <CameraThumbPlaceholder linkOnly={webcam.presentation === 'link'} fill />;
  if (data && 'imageUrl' in data) {
    picture = (
      // eslint-disable-next-line @next/next/no-img-element -- operator-hosted still, not Blob/NWS
      <img src={data.imageUrl} alt="" loading="lazy" className={`${FILL} object-cover`} />
    );
  } else if (stillUrl) {
    picture = <WebcamRefreshingStill src={stillUrl} alt="" className={`${FILL} object-cover`} />;
  }

  return (
    // The card's name is the link people tab to; this makes the picture clickable too.
    <a href={href} tabIndex={-1} aria-hidden="true" className={FILL}>
      {picture}
    </a>
  );
}

export function WebcamCard({ row, featured = false }: { row: PlaceWebcamLive; featured?: boolean }) {
  const { webcam, media } = row;
  const { ago } = freshnessOf(media?.issuedAt);
  // The timelapse is built on its own schedule; the stills refresh at least hourly.
  const expectedEveryHours = webcam.presentation === 'embed-mp4' ? ASRC_WHITEFACE_TIMELAPSE_DEF.expectedEveryHours : 1;
  const state = media ? receiptState({ status: media.status, at: media.issuedAt, expectedEveryHours }) : null;
  return (
    <div className={THUMB_CARD_CLASS}>
      <div className={THUMB_MEDIA_CLASS}>
        <WebcamThumbMedia row={row} />
      </div>
      {featured ? (
        <a href={webcamPagePath(webcam.id)} className="sr-only">
          {webcam.name}
        </a>
      ) : (
        <a href={webcamPagePath(webcam.id)} className="block flex-1 px-2 py-1.5 no-underline">
          <span className={`block ${THUMB_TITLE_CLASS}`}>{webcam.name}</span>
          <span className="mt-0.5 block text-tag leading-tight text-ink-2">
            {state ? (
              <>
                <span
                  className={`mr-1 inline-block h-1.5 w-1.5 rounded-full ${RECEIPT_DOT[state]}`}
                  title={RECEIPT_WORD[state]}
                  aria-hidden="true"
                />
                <span className="sr-only">{RECEIPT_WORD[state]}. </span>
              </>
            ) : null}
            {webcam.presentation === 'link' ? <span className="sr-only">Link only. </span> : null}
            {ago ? `${ago} · ` : ''}
            {webcam.operator}
          </span>
        </a>
      )}
    </div>
  );
}

/** Place webcams in a single row; cameras with no picture follow with a CAMERA tile, and link-only ones are always last. */
export function PlaceWebcamsGrid({ webcams }: { webcams: PlaceWebcamLive[] }) {
  if (webcams.length === 0) return null;
  const { cards, links } = splitWebcamsByPicture(webcams);
  const isLinkOnly = (row: PlaceWebcamLive) => row.webcam.presentation === 'link';
  // Link-only cameras are always the last cards, after any whose picture is just missing right now.
  const ordered = [...cards, ...links.filter((row) => !isLinkOnly(row)), ...links.filter(isLinkOnly)];
  return (
    <section className="border-b border-hairline pb-2.5">
      <h3 className="px-2.5 py-2 font-heading text-tag font-bold uppercase tracking-wide text-ink-2 sm:px-3">
        Webcams
      </h3>
      <ThumbRow label="Webcams">
        {ordered.map((row) => (
          <li key={row.webcam.id}>
            <WebcamCard row={row} />
          </li>
        ))}
      </ThumbRow>
    </section>
  );
}
