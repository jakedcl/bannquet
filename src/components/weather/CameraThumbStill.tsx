'use client';

import { useState } from 'react';
import { CameraIcon } from '@/components/hub/Icons';

/** Fallback tile when a camera has no still, or the still fails to load. */
export function CameraThumbPlaceholder({ linkOnly = false, large = false, fill = false }: { linkOnly?: boolean; large?: boolean; fill?: boolean }) {
  // `fill` sits inside a card's own picture box, so it takes that box's size and frame.
  const box = fill ? 'h-full w-full' : large ? 'well aspect-video w-full max-h-72' : 'well h-16 w-24';
  return (
    <span className={`flex flex-col items-center justify-center gap-0.5 bg-surface-sunken text-ink ${box}`}>
      <CameraIcon className="h-5 w-5" />
      <span className="text-caption font-bold">{linkOnly ? 'LINK ONLY' : 'CAMERA'}</span>
    </span>
  );
}

/** Lazy operator still; swaps to the camera tile if the image does not load. */
export function CameraThumbStill({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <CameraThumbPlaceholder />;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- operator-hosted still, not Blob/NWS
    <img
      src={src}
      alt={alt}
      width={96}
      height={64}
      loading="lazy"
      onError={() => setFailed(true)}
      className="h-16 w-24 well object-cover"
    />
  );
}
