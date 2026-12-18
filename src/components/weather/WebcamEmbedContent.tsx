import { CameraThumbPlaceholder } from '@/components/weather/CameraThumbStill';
import { DirectWebcamStill, OnDemandWebcamPlayer } from '@/components/weather/ExternalWebcamMedia';
import { SourceErrorNote } from '@/components/mountain-weather/SourceErrorNote';
import { SourceReceipt } from '@/components/mountain-weather/kit';
import { ASRC_WHITEFACE_TIMELAPSE_DEF } from '@/lib/mountain-weather/readers/asrc-whiteface-timelapse';
import type { AscrWhitefaceTimelapse } from '@/lib/mountain-weather/readers/asrc-whiteface-timelapse';
import type { NysmCamStill } from '@/lib/mountain-weather/readers/nys-mesonet-cam';
import type { WebcamEmbedMedia } from '@/lib/mountain-weather/read-place-live';
import type { SourceResult } from '@/lib/mountain-weather/source-types';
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

/** Embeds a webcam or clearly labels a source-link-only camera. */
export function WebcamEmbedContent({ webcam, media, selected = false }: { webcam: WebcamDef; media: WebcamEmbedMedia; selected?: boolean }) {
  if (webcam.presentation === 'link') return (
    <a href={webcam.viewUrl} target="_blank" rel="noopener noreferrer" aria-label={`Open ${webcam.name} on the operator site (link only)`}>
      <CameraThumbPlaceholder linkOnly large />
    </a>
  );
  if (webcam.presentation === 'embed-iframe' && webcam.embedUrl) {
    if (webcam.onDemand && !selected) return <OnDemandWebcamPlayer name={webcam.name} url={webcam.embedUrl} stillUrl={webcam.stillUrl} />;
    return (
      <iframe
        title={webcam.name}
        src={webcam.embedUrl}
        className="aspect-video w-full well bg-black"
        allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
        allowFullScreen
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
    );
  }
  if (webcam.presentation === 'embed-mp4' && media) {
    return <TimelapseBlock media={media as SourceResult<AscrWhitefaceTimelapse>} />;
  }
  if (webcam.presentation === 'embed-image') {
    if (media) return <StillBlock webcam={webcam} media={media as SourceResult<NysmCamStill>} />;
    if (webcam.stillUrl) return <DirectWebcamStill name={webcam.name} url={webcam.stillUrl} />;
  }
  return null;
}