import type { Map as MlMap } from 'maplibre-gl';
import type { MapLegendGlyphName } from '@/lib/maps/map-legend-icon';
import { MAP_PIN_GLYPHS, mapPinIconSvgUrl, mapPinImageId } from '@/lib/maps/map-pin-glyphs';

const SDF_SIZE = 64;
const SDF_RADIUS = 10;
/** Widen thin SVG strokes before building the SDF so `icon-color` fills a solid shape. */
const ALPHA_DILATE_RADIUS = 2;

function thickenMapPinSvg(svgText: string): string {
  return svgText
    .replace(/stroke-width="1\.75"/g, 'stroke-width="2.75"')
    .replace(/strokeWidth=\{1\.75\}/g, 'strokeWidth={2.75}');
}

const loadedMaps = new WeakSet<MlMap>();

/** Clears the sprite cache when the map style is replaced or pin SDFs change. */
export function resetMapPinIconSprites(map: MlMap): void {
  for (const glyph of MAP_PIN_GLYPHS) {
    const id = mapPinImageId(glyph);
    if (map.hasImage(id)) map.removeImage(id);
  }
  loadedMaps.delete(map);
}

type SdfImage = { width: number; height: number; data: Uint8Array };

/** Brute-force signed distance field from alpha (fine for 64×64, run once per glyph). */
function alphaToSdf(alpha: Uint8Array, width: number, height: number, radius: number): Uint8Array {
  const out = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const inside = alpha[idx]! > 128;
      let minDist = radius;
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          const neighborInside = alpha[ny * width + nx]! > 128;
          if (neighborInside === inside) continue;
          const d = Math.hypot(dx, dy);
          if (d < minDist) minDist = d;
        }
      }
      const signed = inside ? minDist : -minDist;
      out[idx] = Math.max(0, Math.min(255, Math.round(128 + (signed / radius) * 127)));
    }
  }
  return out;
}

function dilateAlpha(alpha: Uint8Array, width: number, height: number, radius: number): Uint8Array {
  if (radius <= 0) return alpha;
  const out = new Uint8Array(alpha.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let max = 0;
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          if (dx * dx + dy * dy > radius * radius) continue;
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          const v = alpha[ny * width + nx]!;
          if (v > max) max = v;
        }
      }
      out[y * width + x] = max;
    }
  }
  return out;
}

async function svgToSdfImage(svgUrl: string): Promise<SdfImage> {
  const res = await fetch(svgUrl);
  if (!res.ok) throw new Error(`map pin icon fetch failed: ${svgUrl}`);
  const svgText = thickenMapPinSvg(await res.text());
  const blob = new Blob([svgText], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`map pin icon decode failed: ${svgUrl}`));
      el.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = SDF_SIZE;
    canvas.height = SDF_SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas 2d unavailable');
    ctx.clearRect(0, 0, SDF_SIZE, SDF_SIZE);
    ctx.drawImage(img, 0, 0, SDF_SIZE, SDF_SIZE);
    const pixels = ctx.getImageData(0, 0, SDF_SIZE, SDF_SIZE);
    const alpha = new Uint8Array(SDF_SIZE * SDF_SIZE);
    for (let i = 0; i < alpha.length; i++) alpha[i] = pixels.data[i * 4 + 3]!;
    const thick = dilateAlpha(alpha, SDF_SIZE, SDF_SIZE, ALPHA_DILATE_RADIUS);
    const sdf = alphaToSdf(thick, SDF_SIZE, SDF_SIZE, SDF_RADIUS);
    const data = new Uint8Array(SDF_SIZE * SDF_SIZE * 4);
    for (let i = 0; i < sdf.length; i++) {
      data[i * 4] = 255;
      data[i * 4 + 1] = 255;
      data[i * 4 + 2] = 255;
      data[i * 4 + 3] = sdf[i]!;
    }
    return { width: SDF_SIZE, height: SDF_SIZE, data };
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function addGlyphImage(map: MlMap, glyph: MapLegendGlyphName): Promise<void> {
  const id = mapPinImageId(glyph);
  if (map.hasImage(id)) return;
  const image = await svgToSdfImage(mapPinIconSvgUrl(glyph));
  map.addImage(id, image, { sdf: true, pixelRatio: 1 });
}

/** Registers every map pin SDF sprite once per MapLibre map instance. */
export async function ensureMapPinIconSprites(map: MlMap): Promise<void> {
  if (loadedMaps.has(map)) return;
  await Promise.all(MAP_PIN_GLYPHS.map((glyph) => addGlyphImage(map, glyph)));
  loadedMaps.add(map);
}

export function mapPinSpritesReady(map: MlMap): boolean {
  return loadedMaps.has(map);
}