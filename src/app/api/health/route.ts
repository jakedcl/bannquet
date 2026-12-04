import { NextResponse } from 'next/server';
import { getHealthReport } from '@/lib/health';

export const dynamic = 'force-dynamic';

export async function GET() {
  const report = await getHealthReport();
  // 503 only when the database is down. A single feed outage is in the body so
  // the uptime check can open an issue without looking like the whole site is down.
  const status = report.checks.database.ok ? 200 : 503;
  return NextResponse.json(report, {
    status,
    headers: {
      'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=60',
    },
  });
}
