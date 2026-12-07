import * as Sentry from '@sentry/nextjs';

export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    await import('./sentry.server.config');
  }

  // Do not init Sentry on the edge runtime. Middleware was posting tens of
  // thousands of ingest envelopes this billing cycle (counted as Vercel
  // Observability events) while tracesSampleRate is 0 and almost none were
  // stored as errors. Node still captures useful server errors.
}

export const onRequestError = Sentry.captureRequestError;
