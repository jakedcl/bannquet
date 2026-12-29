'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

function subscribeReducedMotion(listener: () => void) {
  const media = window.matchMedia(REDUCED_MOTION);
  media.addEventListener('change', listener);
  return () => media.removeEventListener('change', listener);
}

/**
 * A timelapse that plays by itself, silent and on repeat, while it is on screen. It downloads only once it is
 * scrolled to. People who ask for less motion get a paused video with controls.
 */
export function LoopingTimelapse({
  src,
  title,
  className,
  controls = false,
}: {
  src: string;
  title: string;
  className: string;
  controls?: boolean;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  );

  useEffect(() => {
    const video = ref.current;
    if (!video || reducedMotion) return;
    // Browsers only autoplay muted video, and React does not put `muted` in the server HTML.
    video.muted = true;
    const observer = new IntersectionObserver(([entry]) => {
      // A refused play (low-power mode) leaves the first frame showing.
      if (entry.isIntersecting) video.play().catch(() => {});
      else video.pause();
    });
    observer.observe(video);
    return () => {
      observer.disconnect();
      video.pause();
    };
  }, [src, reducedMotion]);

  return (
    <video
      ref={ref}
      className={className}
      src={src}
      aria-label={title}
      controls={controls || reducedMotion}
      loop
      muted
      playsInline
      preload="metadata"
    />
  );
}
