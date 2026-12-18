import { SourceErrorNote } from '@/components/mountain-weather/SourceErrorNote';
import { SourceReceipt } from '@/components/mountain-weather/kit';
import { ASRC_WHITEFACE_TIMELAPSE_DEF } from '@/lib/mountain-weather/readers/asrc-whiteface-timelapse';
import type { AscrWhitefaceTimelapse } from '@/lib/mountain-weather/readers/asrc-whiteface-timelapse';
import type { NysmCamStill } from '@/lib/mountain-weather/readers/nys-mesonet-cam';
import type { WebcamEmbedMedia } from '@/lib/mountain-weather/read-place-live';
import type { SourceResult } from '@/lib/mountain-weather/source-types';
import { WebcamUnavailableNotice } from '@/components/weather/WebcamUnavailableNotice';
import type { WebcamAvailabilityState } from '@/lib/mountain-weather/webcam-availability';
import type { WebcamDef } from '@/lib/mountain-weather/webcams';

function TimelapseBlock({ media }: { media: SourceResult<AscrWhitefaceTimelapse> }) {
  const def = ASRC_WHITEFACE_TIMELAPSE_DEF;
  if (media.status === 'error' || !media.data) {
    return <SourceErrorNote label="Whiteface timelapse" href={media.sourceUrl ?? def.url} />;
  }
  return (
    <>
      <video className="max-h-72 w-full well bg-black md:max-h-96" controls playsInline preload="metadata" src={media.data.mp4Url}>
        Timelapse MP4
      </video>
      <SourceReceipt
        org={def.org}
        product="Whiteface summit timelapse"
        at={media.issuedAt}
        verb="updated"
        status={media.status}
        expectedEveryHours={def.expectedEveryHours}
        href={media.sourceUrl}
      />
    </>
  );
}

function StillBlock({ webcam, media }: { webcam: WebcamDef; media: SourceResult<NysmCamStill> }) {
  if (media.status === 'error' || !media.data) {
    return <SourceErrorNote label={webcam.name} href={media.sourceUrl ?? webcam.viewUrl} />;
  }
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- operator-hosted still, not Blob/NWS */}
      <img src={media.data.imageUrl} alt={webcam.name} className="max-h-72 w-full well object-contain bg-black md:max-h-96" />
      <SourceReceipt
        org={webcam.operator}
        product={webcam.name}
        at={media.issuedAt}
        verb="updated"
        status={media.status}
        expectedEveryHours={5 / 60}
        href={media.sourceUrl}
      />
    </>
  );
}

/** Embeds a webcam when presentation is not link-only; otherwise null. */
export function WebcamEmbedContent({
  webcam,
  media,
  availability = 'up',
}: {
  webcam: WebcamDef;
  media: WebcamEmbedMedia;
  availability?: WebcamAvailabilityState;
}) {
  if (availability === 'down') {
    return <WebcamUnavailableNotice operator={webcam.operator} operatorUrl={webcam.viewUrl} />;
  }
  if (webcam.presentation === 'embed-iframe' && webcam.embedUrl) {
    return (
      <iframe
        title={webcam.name}
        src={webcam.embedUrl}
        className="aspect-video w-full well bg-black"
        allowFullScreen
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
    );
  }
  if (webcam.presentation === 'embed-mp4' && media) {
    return <TimelapseBlock media={media as SourceResult<AscrWhitefaceTimelapse>} />;
  }
  if (webcam.presentation === 'embed-image' && media) {
    return <StillBlock webcam={webcam} media={media as SourceResult<NysmCamStill>} />;
  }
  return null;
}