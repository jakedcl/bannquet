/**
 * Rebuilds config/mountains.json (one record per summit) and its review report. Offline: reads the
 * weather places, the peak lists and the Peak Finder chunks already in the repo.
 *
 *   npx tsx scripts/mountains/build-mountains.ts
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { allPeaks } from '../../src/lib/challenges';
import { allMountainPlaces } from '../../src/lib/mountain-weather/places';
import {
  PEAK_FINDER_METERS,
  SAME_NAME_METERS,
  SAME_SUMMIT_METERS,
  buildMountains,
  PEAK_FINDER_NAME_METERS,
  finderLabelFor,
  matchPlacesToPeaks,
  metersBetween,
  type FinderPeak,
  type MatchPeak,
  type MatchPlace,
} from '../../src/lib/mountains-match';

const ROOT = resolve(__dirname, '../..');
const FINDER_DIR = resolve(ROOT, 'public/peak-finder/peaks');

const places: MatchPlace[] = allMountainPlaces().map((p) => ({
  id: p.id, name: p.name, state: p.state, lat: p.lat, lng: p.lng, elevationFt: p.elevationFt, isBase: p.isBase,
}));
const peaks: MatchPeak[] = allPeaks().map((p) => ({ slug: p.slug, name: p.name, listId: p.listId, lat: p.lat, lng: p.lng, elevationFt: p.elevationFt }));

/** Peak Finder chunks are 2° cells named by their south-west corner; these cover NY, VT, NH and ME. */
function loadFinderPeaks(): FinderPeak[] {
  const index = JSON.parse(readFileSync(resolve(FINDER_DIR, 'index.json'), 'utf8')) as { chunks: Array<{ id: string }> };
  const out: FinderPeak[] = [];
  for (const { id } of index.chunks) {
    const m = /^n(\d+)w(\d+)$/.exec(id);
    if (!m || Number(m[1]) < 40 || Number(m[1]) > 46 || Number(m[2]) > 80 || Number(m[2]) < 66) continue;
    const chunk = JSON.parse(readFileSync(resolve(FINDER_DIR, 'us', `${id}.v1.json`), 'utf8')) as { peaks: Array<[string, number, number, number]> };
    for (const [name, lng, lat, elevationM] of chunk.peaks) out.push({ name, lat: lat / 1e4, lng: lng / 1e4, elevationM });
  }
  return out;
}

const finder = loadFinderPeaks();
const mountains = buildMountains(places, peaks, finder);
const matches = matchPlacesToPeaks(places, peaks);

writeFileSync(
  resolve(ROOT, 'config/mountains.json'),
  `${JSON.stringify(
    {
      version: 1,
      note: 'One record per summit. Built by scripts/mountains/build-mountains.ts from places.json, config/challenges and the Peak Finder peaks; see docs/internal/mountains-report.md. A place or a list peak belongs to at most one mountain.',
      mountains: mountains.map((m) => ({ id: m.id, name: m.name, state: m.state, lat: m.lat, lon: m.lng, elevationFt: m.elevationFt, place: m.place, peaks: m.peaks, peakFinderName: m.peakFinderName })),
    },
    null,
    2,
  )}\n`,
);

const ft = (n: number) => `${n.toLocaleString('en-US')} ft`;
const lines: string[] = [];
const push = (...rows: string[]) => lines.push(...rows);
const onList = mountains.filter((m) => m.peaks.length);
const notOnList = mountains.filter((m) => !m.peaks.length);
const bases = places.filter((p) => p.isBase);
const finderHits = mountains.filter((m) => m.peakFinderName);

push(
  '# Mountains: match report',
  '',
  'Built by `scripts/mountains/build-mountains.ts` into `config/mountains.json`. Phase 3a of the cleanup plan (`docs/internal/roadmap.md`): nothing on the site reads the file yet.',
  '',
  `**${mountains.length} mountains.** ${peaks.length} list peaks and ${places.length} weather places. ${matches.length} places are the same summit as a list peak; ${notOnList.length} summit places are on no list; ${bases.length} places are bases (towns, notches, parks) and are not mountains. ${finderHits.length} of ${mountains.length} mountains have a Peak Finder label.`,
  '',
  '## Rules',
  `- A summit place and a list peak are one mountain when they are within ${SAME_SUMMIT_METERS} m, or within ${(SAME_NAME_METERS / 1000).toFixed(1)} km and share a name word ("Mount", "Mountain" and "Peak" are ignored).`,
  '- When they match, the peak list\'s name, point and elevation win (they are the vetted summit values). The place keeps its id, so weather links do not change.',
  `- A mountain's Peak Finder label is the nearest one sharing a name word within ${(PEAK_FINDER_NAME_METERS / 1000).toFixed(1)} km, else the nearest of any name within ${PEAK_FINDER_METERS} m.`,
  '',
  '## Places that are also list peaks',
  '',
  '| Place | List peak | Apart | Place elevation | List elevation |',
  '| --- | --- | ---: | ---: | ---: |',
  ...matches.map(({ place, peak, meters, byName }) =>
    `| ${place.name} | ${peak.name} (${peak.listId}) | ${meters} m${byName ? ', by name' : ''} | ${place.elevationFt === null ? '?' : ft(place.elevationFt)} | ${ft(peak.elevationFt)} |`,
  ),
  '',
);

const disagree = matches.filter(({ place, peak }) => place.elevationFt !== null && Math.abs(place.elevationFt - peak.elevationFt) >= 20);
push('## Elevations that disagree by 20 ft or more', '');
if (disagree.length) {
  push('The mountain uses the list elevation. The place catalog still shows its own number on weather pages.', '');
  for (const { place, peak } of disagree) push(`- ${place.name}: place ${ft(place.elevationFt ?? 0)}, list ${ft(peak.elevationFt)} (${place.elevationFt! > peak.elevationFt ? '+' : ''}${place.elevationFt! - peak.elevationFt} ft)`);
} else push('None.');
const far = matches.filter((m) => m.meters > 300);
if (far.length) {
  push('', '## Place pins more than 300 m from the summit', '');
  for (const m of far) push(`- ${m.place.name}: ${m.meters} m from the list summit point.`);
}

push('', '## Summit places on no list', '', notOnList.map((m) => `${m.name} (${m.state})`).join(', ') + '.', '');
push('## Bases (not mountains)', '', bases.map((p) => p.name).join(', ') + '.', '');

push('## List peaks with no weather place', '');
for (const listId of ['adk46', 'cat3500', 'nh48', 'vt4000', 'me4000']) {
  const rows = onList.filter((m) => !m.place && m.peaks.some((slug) => peaks.find((p) => p.slug === slug)?.listId === listId));
  push(`- **${listId}** (${rows.length}): ${rows.map((m) => m.name).join(', ')}`);
}

const label = (m: (typeof mountains)[number]) => `${m.name}${m.name.includes('(') ? '' : ` (${m.state})`}`;
const labels = mountains.map((m) => ({ m, hit: finderLabelFor(m.lat, m.lng, m.name, finder) }));
const offPoints = labels.filter(({ m, hit }) => m.peaks.length && hit?.sameName && hit.meters > 150);
push('', `## List points that look off (${offPoints.length})`, '');
push(
  'Peak Finder has a label with the same name more than 150 m from the list point. Route uploads suggest a summit only within 50 m of the list point and count one within 152 m (`src/lib/challenges.ts`), so these peaks may never be picked up from a GPS track. Worth checking the coordinates in `config/challenges`.',
  '',
);
for (const { m, hit } of offPoints.sort((a, b) => b.hit!.meters - a.hit!.meters)) push(`- ${label(m)}: "${hit!.peak.name}" is ${hit!.meters} m away`);
const misses = labels.filter(({ hit }) => !hit);
push('', `## No Peak Finder label (${misses.length})`, '', `Nothing with the same name within ${(PEAK_FINDER_NAME_METERS / 1000).toFixed(1)} km and nothing at all within ${PEAK_FINDER_METERS} m.`, '');
for (const { m } of misses) {
  const close = finder.map((f) => ({ f, d: metersBetween(m.lat, m.lng, f.lat, f.lng) })).sort((x, y) => x.d - y.d)[0];
  push(`- ${label(m)}: nearest label ${close ? `"${close.f.name}", ${Math.round(close.d)} m` : 'none'}`);
}
const renamed = labels.filter(({ hit }) => hit && !hit.sameName);
push('', '## Peak Finder uses another name', '');
push(renamed.length ? renamed.map(({ m, hit }) => `- ${label(m)}: "${hit!.peak.name}", ${hit!.meters} m`).join('\n') : 'None.');

writeFileSync(resolve(ROOT, 'docs/internal/mountains-report.md'), `${lines.join('\n')}\n`);
console.log(`${mountains.length} mountains, ${matches.length} place-peak matches, ${finderHits.length} with Peak Finder labels`);
