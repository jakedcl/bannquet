export const dynamic = 'force-dynamic';

/**
 * A check that the site is up and answering, for an uptime monitor. It reads no database and fetches nothing, so a
 * monitor hitting it every minute costs nothing. (The home page runs the weather loads, and /api/health wakes Neon.)
 */
export function GET() {
  return new Response('ok', {
    headers: { 'Cache-Control': 'no-store', 'Content-Type': 'text/plain; charset=utf-8' },
  });
}

export function HEAD() {
  return new Response(null, { headers: { 'Cache-Control': 'no-store' } });
}
