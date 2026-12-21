#!/usr/bin/env node
/**
 * Merge config/mountain-weather/webcam-unpinned-pins.json into webcams.json:
 * - set lat/lon/elevationFt on each listed camera
 * - drop dynamic:false and catalogOnly:true so default dynamic linking applies
 * - merge optional placeIds from the pins file
 * - never touch sugarbush-*, mwo-*, or ne511-* hub cameras
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const webcamsPath = path.join(ROOT, 'config/mountain-weather/webcams.json');
const pinsPath = path.join(ROOT, 'config/mountain-weather/webcam-unpinned-pins.json');

const webcams = JSON.parse(fs.readFileSync(webcamsPath, 'utf8'));
const pinsDoc = JSON.parse(fs.readFileSync(pinsPath, 'utf8'));

const PIN_FIELDS = pinsDoc.pins ?? {};
const PLACE_IDS = pinsDoc.placeIds ?? {};

const PRESERVE_PREFIXES = ['sugarbush-', 'mwo-', 'ne511-'];

function preserved(id) {
  return PRESERVE_PREFIXES.some((p) => id.startsWith(p));
}

let applied = 0;
const missing = [];

for (const [id, pin] of Object.entries(PIN_FIELDS)) {
  const row = webcams.webcams[id];
  if (!row) {
    missing.push(id);
    continue;
  }
  if (preserved(id)) continue;

  if (pin.lat == null || pin.lon == null) {
    throw new Error(`Pin ${id} missing lat/lon`);
  }
  row.lat = pin.lat;
  row.lon = pin.lon;
  if (pin.elevationFt !== undefined) {
    row.elevationFt = pin.elevationFt;
  }

  delete row.dynamic;
  delete row.catalogOnly;

  const extraPlaces = PLACE_IDS[id];
  if (extraPlaces?.length) {
    const merged = new Set([...(row.placeIds ?? []), ...extraPlaces]);
    row.placeIds = [...merged];
  }

  applied += 1;
}

if (missing.length) {
  throw new Error(`Pins file references unknown webcam ids: ${missing.join(', ')}`);
}

fs.writeFileSync(webcamsPath, `${JSON.stringify(webcams, null, 2)}\n`);
console.log(`Applied ${applied} pins to ${webcamsPath}`);