import { loadFreshwaterBoard } from '@/lib/fishing/freshwater-page-data';
import { readFreshwaterState, readFreshwaterTab } from '@/lib/fishing/freshwater-states';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const state = readFreshwaterState(searchParams.get('state') ?? undefined);
  const tab = readFreshwaterTab(searchParams.get('tab') ?? undefined);
  const now = Date.now();

  try {
    const body = await loadFreshwaterBoard(state, tab, now);
    return Response.json(body, {
      headers: {
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (error) {
    console.error('Freshwater board API failed', error);
    return Response.json({ error: 'Freshwater data did not load.' }, { status: 500 });
  }
}