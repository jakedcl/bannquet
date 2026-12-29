import { LoopingTimelapse } from '@/components/weather/LoopingTimelapse';
import { CameraThumbPlaceholder } from '@/components/weather/CameraThumbStill';
import { DirectWebcamStill, OnDemandWebcamPlayer } from '@/components/weather/ExternalWebcamMedia';
import { SourceErrorNote } from '@/components/mountain-weather/SourceErrorNote';
import { SourceReceipt } from '@/components/mountain-weather/kit';
import { ASRC_WHITEFACE_TIMELAPSE_DEF } from '@/lib/mountain-weather/readers/asrc-whiteface-timelapse';
import type { AscrWhitefaceTimelapse } from '@/lib/mountain-weather/readers/asrc-whiteface-timelapse';
import type { NysmCamStill } from '@/lib/mountain-weather/readers/nys-mesonet-cam';
import type { WebcamEmbedMedia } from '@/lib/mountain-weather/read-place-live';
import type { SourceResult } from '@/lib/mountain-weather/source-types';
import { WebcamRefreshingStill } from '@/components/weather/WebcamRefreshingStill';
import { WebcamUnavailableNotice } from '@/components/weather/WebcamUnavailableNotice';
import { parseCompassCctvRef, type CompassCctvStill } from '@/lib/mountain-weather/readers/compass-ne-cctv';
import type { WebcamAvailability, WebcamAvailabilityState } from '@/lib/mountain-weather/webcam-availability';
import { webcamUsesStillInsteadOfIframe } from '@/lib/mountain-weather/webcam-availability';
import type { WebcamDef } from '@/lib/mountain-weather/webcams';

function TimelapseBlock({ media }: { media: SourceResult<AscrWhitefaceTimelapse> }) {
  const def = ASRC_WHITEFACE_TIMELAPSE_DEF;
  if (media.status === 'error' || !media.data) {
    return <SourceErrorNote label="Whiteface timelapse" href={media.sourceUrl ?? def.url} />;
  }
  return (
    <>
      <LoopingTimelapse
        src={media.data.mp4Url}
        title="Whiteface summit timelapse"
        className="max-h-72 w-full well bg-black md:max-h-96"
        controls
      />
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

function CompassStillBlock({ webcam, media }: { webcam: WebcamDef; media: SourceResult<CompassCctvStill> }) {
  if (media.status === 'error' || !media.data) {
    return <SourceErrorNote label={webcam.name} href={media.sourceUrl ?? webcam.viewUrl} />;
  }
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- Compass CCTV JPEG via Bannquet proxy */}
      <img
        src={media.data.imageUrl}
        alt={webcam.name}
        className="max-h-72 w-full well object-contain bg-black md:max-h-96"
      />
      <SourceReceipt
        org={webcam.operator}
        product={webcam.name}
        at={media.issuedAt}
        verb="updated"
        status={media.status}
        expectedEveryHours={1}
        href={webcam.viewUrl}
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

/** Embeds a webcam, labels link-only feeds, and honors availability when embeddable. */
export function WebcamEmbedContent({
  webcam,
  media,
  selected = false,
  availability = 'up',
  availabilityDetail = null,
}: {
  webcam: WebcamDef;
  media: WebcamEmbedMedia;
  selected?: boolean;
  availability?: WebcamAvailabilityState;
  availabilityDetail?: WebcamAvailability | null;
}) {
  if (webcam.presentation === 'link') {
    const linkStill = webcam.stillUrl ?? availabilityDetail?.previewUrl;
    return (
      <a href={webcam.viewUrl} target="_blank" rel="noopener noreferrer" aria-label={`Open ${webcam.name} on the operator site (link only)`}>
        {linkStill ? (
          <WebcamRefreshingStill src={linkStill} alt={webcam.name} />
        ) : (
          <CameraThumbPlaceholder linkOnly large />
        )}
      </a>
    );
  }

  const detail: WebcamAvailability =
    availabilityDetail ?? { state: availability, reason: null, checkedAt: new Date().toISOString() };

  if (webcamUsesStillInsteadOfIframe(webcam, detail) && webcam.stillUrl) {
    return (
      <>
        <WebcamRefreshingStill src={webcam.stillUrl} alt={webcam.name} />
        <p className="mt-2 text-caption text-ink-2">
          Live player cannot be embedded here; showing the operator&apos;s latest still image instead.{' '}
          <a href={webcam.viewUrl} target="_blank" rel="noopener noreferrer" className="font-bold underline">
            Open on {webcam.operator} ›
          </a>
        </p>
      </>
    );
  }

  if (detail.state === 'down') {
    return <WebcamUnavailableNotice operator={webcam.operator} operatorUrl={webcam.viewUrl} />;
  }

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
    if (media) {
      if (parseCompassCctvRef(webcam.sourceId)) {
        return <CompassStillBlock webcam={webcam} media={media as SourceResult<CompassCctvStill>} />;
      }
      return <StillBlock webcam={webcam} media={media as SourceResult<NysmCamStill>} />;
    }
    if (webcam.stillUrl) return <DirectWebcamStill name={webcam.name} url={webcam.stillUrl} />;
  }
  return null;
}