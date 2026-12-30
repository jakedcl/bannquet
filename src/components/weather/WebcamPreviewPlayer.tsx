'use client';

import { useEffect, useRef, useState } from 'react';
import { CameraThumbPlaceholder } from '@/components/weather/CameraThumbStill';
import { webcamPlaybackUrl } from '@/lib/mountain-weather/webcam-playback';

/** Release offscreen players, including cards scrolled out of a horizontal row. */
export function WebcamPreviewPlayer({ src, title }: { src: string; title: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    const node = host.current;
    if (!node) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false;
    const update = () => setUrl(visible ? webcamPlaybackUrl(src, reduced.matches) : null);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    observer.observe(node);
    reduced.addEventListener('change', update);
    return () => {
      observer.disconnect();
      reduced.removeEventListener('change', update);
    };
  }, [src]);

  return (
    <div ref={host} className="relative h-full w-full bg-surface-sunken">
      <CameraThumbPlaceholder fill />
      {url ? (
        <iframe
          title={title}
          src={url}
          className="pointer-events-none absolute inset-0 block h-full w-full"
          allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
          allowFullScreen
          referrerPolicy="no-referrer-when-downgrade"
        />
      ) : null}
    </div>
  );
}
