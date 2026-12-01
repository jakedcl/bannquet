import { authorizeCronRequest } from '@/lib/cron-auth';
import { isDatabaseConfigured } from '@/db';
import { refreshUsgsFlowMedians } from '@/lib/fishing/usgs-median-store';

export const maxDuration = 60;

export async function GET(request: Request) {
  if (!authorizeCronRequest(request)) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return Response.json({ error: 'DATABASE_URL is not set' }, { status: 503 });
  }

  try {
    const result = await refreshUsgsFlowMedians();
    return Response.json({ ok: true, ...result });
  } catch (error) {
    console.error('USGS flow medians cron failed', error);
    return Response.json({ error: 'Refresh failed' }, { status: 500 });
  }
}