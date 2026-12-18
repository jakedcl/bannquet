'use client';

import { useEffect, useState } from 'react';
import { WebcamEmbedContent } from '@/components/weather/WebcamEmbedContent';
import { Notice } from '@/components/hub/Notice';
import type { WebcamAvailability } from '@/lib/mountain-weather/webcam-availability';
import type { WebcamSidebarEmbedPayload } from '@/lib/mountain-weather/webcam-embed-load';
import type { WebcamDef } from '@/lib/mountain-weather/webcam-registry';

export function MapDetailWebcamEmbed({ webcamId }: { webcamId: string }) {
  const [payload, setPayload] = useState<WebcamSidebarEmbedPayload | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    let cancelled = false;
    void fetch(`/api/weather/webcams/${encodeURIComponent(webcamId)}/live-embed`, { credentials: 'same-origin' })
      .then(async (res) => {
        if (!res.ok) throw new Error(String(res.status));
        return res.json() as Promise<WebcamSidebarEmbedPayload>;
      })
      .then((body) => {
        if (cancelled) return;
        setPayload(body);
        setStatus('ready');
      })
      .catch(() => {
        if (!cancelled) setStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, [webcamId]);

  if (status === 'loading') {
    return <p className="px-3 pb-3 text-meta text-ink-2">Loading live view…</p>;
  }
  if (status === 'error' || !payload) {
    return (
      <div className="px-3 pb-3">
        <Notice tone="warn">The live view did not load. Open the webcam page or try again in a minute.</Notice>
      </div>
    );
  }

  return (
    <div className="px-3 pb-3">
      <WebcamEmbedContent
        webcam={payload.webcam as WebcamDef}
        media={payload.media}
        selected
        availability={payload.availability.state}
        availabilityDetail={payload.availability as WebcamAvailability}
      />
    </div>
  );
}