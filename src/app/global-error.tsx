'use client';

import * as Sentry from '@sentry/nextjs';
import { useEffect } from 'react';
import './globals.css';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body>
        <div className="page-frame mt-8">
          <h1 className="t-title">Something broke</h1>
          <p className="t-body mt-3">This page did not load. Try again in a minute.</p>
          <button type="button" className="mt-4 underline" onClick={reset}>
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
