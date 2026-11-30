import { loadNyDecBackcountry, HIGH_PEAKS_TEST_BBOX } from '../src/lib/backcountry/ny-dec.ts';

async function size(zoom) {
  const r = await loadNyDecBackcountry({ bbox: HIGH_PEAKS_TEST_BBOX, zoom });
  const json = JSON.stringify(r);
  const trails = r.features.filter((f) => f.properties?.kind === 'trail');
  const verts = trails.reduce((n, f) => {
    const g = f.geometry;
    if (g?.type === 'LineString') return n + g.coordinates.length;
    if (g?.type === 'MultiLineString') return n + g.coordinates.reduce((s, line) => s + line.length, 0);
    return n;
  }, 0);
  return { zoom, kb: Math.round((json.length / 1024) * 10) / 10, bytes: json.length, trailVerts: verts, counts: r.counts };
}

const z11 = await size(11);
const z14 = await size(14);
console.log(JSON.stringify({ beforeKbZ11: 770, after: { z11, z14 } }, null, 2));