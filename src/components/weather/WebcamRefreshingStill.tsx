'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

/** Operator still that refreshes on an interval (IPCamLive snapshots, YouTube poster stills). */
export function WebcamRefreshingStill({
  src,
  alt,
  refreshSeconds = 60,
  className = 'max-h-72 w-full well object-contain bg-black md:max-h-96',
  fallback = null,
}: {
  src: string;
  alt: string;
  refreshSeconds?: number;
  className?: string;
  /** Shown when the picture does not load; the next refresh tries again. */
  fallback?: ReactNode;
}) {
  const [cacheKey, setCacheKey] = useState(() => Date.now());
  const [failedKey, setFailedKey] = useState<number | null>(null);

  const image = useRef<HTMLImageElement>(null);

  // The server-rendered picture can fail before React is listening, so its error event is never seen.
  useEffect(() => {
    const node = image.current;
    if (node?.complete && node.naturalWidth === 0) setFailedKey(cacheKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- first render only; onError covers every later picture
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => setCacheKey(Date.now()), refreshSeconds * 1000);
    return () => window.clearInterval(id);
  }, [refreshSeconds]);

  const url = src.includes('?') ? `${src}&t=${cacheKey}` : `${src}?t=${cacheKey}`;

  if (fallback && failedKey === cacheKey) return fallback;

  return (
    // eslint-disable-next-line @next/next/no-img-element -- operator-hosted still, not Blob/NWS
    <img
      ref={image}
      src={url}
      alt={alt}
      className={className}
      loading="lazy"
      decoding="async"
      onError={() => setFailedKey(cacheKey)}
    />
  );
}