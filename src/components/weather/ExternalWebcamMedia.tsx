'use client';

import { useState } from 'react';
import { Button } from '@/components/hub/Button';

/** Provider-controlled players stay unloaded in lists and multi-camera place pages until requested. */
export function OnDemandWebcamPlayer({ name, url, stillUrl }: { name: string; url: string; stillUrl?: string | null }) {
  const [opened, setOpened] = useState(false);
  if (!opened) return (
    <div className="space-y-2">
      {stillUrl ? <DirectWebcamStill key={stillUrl} name={name} url={stillUrl} /> : null}
      <Button onClick={() => setOpened(true)}>Open camera player</Button>
    </div>
  );
  return (
    <div className="space-y-2">
      <iframe title={name} src={url} className="aspect-video w-full well bg-black"
        allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
        allowFullScreen loading="lazy" referrerPolicy="strict-origin-when-cross-origin" />
      <Button size="sm" onClick={() => setOpened(false)}>Close player</Button>
    </div>
  );
}

/** The operator owns the image and its timestamp; a successful request does not prove it is current. */
export function DirectWebcamStill({ name, url }: { name: string; url: string }) {
  const [src, setSrc] = useState(url);
  const [failed, setFailed] = useState(false);
  function refresh() {
    const next = new URL(url);
    next.searchParams.set('_bq_refresh', String(Date.now()));
    setFailed(false);
    setSrc(next.toString());
  }
  return (
    <div className="space-y-2">
      {failed ? <p className="text-sm text-ink-2">The source image did not load. Try again or open the original camera page.</p> : (
        // eslint-disable-next-line @next/next/no-img-element -- operator-hosted still
        <img src={src} alt={name} onError={() => setFailed(true)} loading="lazy"
          className="max-h-72 w-full well object-contain bg-black md:max-h-96" />
      )}
      <p className="text-xs text-ink-2">Image freshness depends on the operator.</p>
      <Button size="sm" onClick={refresh}>Refresh image</Button>
    </div>
  );
}
