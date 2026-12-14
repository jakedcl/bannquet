// Copies MapLibre's web worker from node_modules into public/ so it always matches the installed maplibre-gl.
// Maps load it via src/lib/maps/maplibre-worker.ts (`/maplibre-gl-worker.mjs?v=<version>`). A stale copy (an older
// worker next to a newer library) shares no data layout with the page, which breaks label placement every frame.
import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const from = join(root, 'node_modules', 'maplibre-gl', 'dist', 'maplibre-gl-worker.mjs');
const to = join(root, 'public', 'maplibre-gl-worker.mjs');

mkdirSync(dirname(to), { recursive: true });
copyFileSync(from, to);
console.log('maplibre worker synced to public/maplibre-gl-worker.mjs');
