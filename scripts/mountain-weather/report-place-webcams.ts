/**
 * Per-place webcam report: explicit config, linked-station cams, dynamic distance matches, and the combined list.
 *
 *   npm run report:place-webcams
 */
import { allMountainPlacesFromFiles } from '../../src/lib/mountain-weather/places-from-files';
import { explicitWebcamsForPlace } from '../../src/lib/mountain-weather/place-webcams';
import { webcamsFromFiles } from '../../src/lib/mountain-weather/webcams-from-files';

const ALL_WEBCAMS = webcamsFromFiles();

const ft = (n: number | null) => (n === null ? '?' : `${n.toLocaleString('en-US')} ft`);
const names = (ids: string[]) => (ids.length ? ids.join(', ') : 'none');

const places = allMountainPlacesFromFiles();
const lines: string[] = [];
let currentSection = '';

for (const place of places) {
  const explicit = explicitWebcamsForPlace(place.id, ALL_WEBCAMS);
  const section = `${place.state.toUpperCase()} · ${place.sectionTitle}`;
  if (section !== currentSection) {
    lines.push('', `## ${section}`, '');
    currentSection = section;
  }
  lines.push(`### ${place.name} (${ft(place.elevationFt)}${place.isBase ? ', base or town' : ''})`);
  lines.push(`- Explicit: ${names(explicit.map((w) => w.id))}`);
  lines.push(`- From stations: (run against catalog DB for linked/dynamic breakdown)`);
  lines.push(`- Dynamic: (run against catalog DB for linked/dynamic breakdown)`);
  lines.push(`- Final (explicit only in this offline report): ${names(explicit.map((w) => w.id))}`);
}

lines.unshift(
  '# Place webcams (explicit config only)',
  '',
  'Linked-station and dynamic rows need the Postgres catalog; this offline report lists explicit `placeIds` only.',
  '',
  `Places: ${places.length}. Radius: see docs/internal/webcams.md.`,
);

process.stdout.write(`${lines.join('\n')}\n`);