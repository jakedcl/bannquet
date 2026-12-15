/**
 * Records map legend layer toggles as one structured runtime log line per request.
 * Vercel Web Analytics custom events need a paid plan; this stays on the free log drain path.
 */
export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return new Response(null, { status: 400 });
  }
  if (!payload || typeof payload !== 'object') {
    return new Response(null, { status: 400 });
  }
  const record = payload as Record<string, unknown>;
  const mapId = typeof record.mapId === 'string' ? record.mapId : '';
  const layerId = typeof record.layerId === 'string' ? record.layerId : '';
  const on = record.on === true;
  if (!mapId || !layerId) {
    return new Response(null, { status: 400 });
  }
  console.log(
    JSON.stringify({
      event: 'map_layer_toggle',
      mapId,
      layerId,
      on,
      t: typeof record.t === 'number' ? record.t : Date.now(),
    }),
  );
  return new Response(null, { status: 204 });
}