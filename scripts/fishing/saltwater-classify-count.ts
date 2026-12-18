/**
 * Live count helper (not CI). Usage: npx tsx scripts/fishing/saltwater-classify-count.ts
 */
import { STATE_VIEW_BOUNDS } from '@/lib/backcountry/state-bbox';
import { locationFromGeometry } from '@/lib/fishing/fishing-waters-geometry';
import { loadCtFishing } from '@/lib/fishing/ct-fishing';
import { loadMaFishing } from '@/lib/fishing/ma-fishing';
import { loadMeFishing } from '@/lib/fishing/me-fishing';
import { loadNjFishing } from '@/lib/fishing/nj-fishing';
import { loadRiFishing } from '@/lib/fishing/ri-fishing';
import { prefetchNhdSalinity } from '@/lib/fishing/nhd-water-salinity';
import {
  accessSpotNeedsNhd,
  classifySaltwaterGisSpot,
  isUncertainSalinity,
  SALTWATER_GIS_SOURCE_NOTES,
} from '@/lib/fishing/saltwater-spot-classify';
import { assembleSaltwaterRows, SALTWATER_SPOT_TYPES } from '@/lib/fishing/saltwater-rows';
import { buildSaltwaterGisRows } from '@/lib/fishing/fishing-waters';
import { fetchSaltwaterGis } from '@/lib/fishing/saltwater-waters-gis';

const LOADERS = [
  ['nj', loadNjFishing, 12] as const,
  ['ct', loadCtFishing, 12] as const,
  ['ri', loadRiFishing, 8] as const,
  ['me', loadMeFishing, 12] as const,
  ['ma', loadMaFishing, 8] as const,
];

type Bucket = { toFresh: number; staySalt: number; uncertain: number };

async function main() {
  process.env.BANNQUET_NHD_UNCACHED = '1';
  const bySource = new Map<string, Bucket>();
  const uncertainList: { id: string; name: string; source: string; reason: string }[] = [];
  const memory = new Map<string, import('@/lib/fishing/nhd-water-salinity').NhdSalinityResult>();

  function bump(source: string, key: keyof Bucket) {
    const row = bySource.get(source) ?? { toFresh: 0, staySalt: 0, uncertain: 0 };
    row[key] += 1;
    bySource.set(source, row);
  }

  for (const [code, loader, zoom] of LOADERS) {
    const bbox = STATE_VIEW_BOUNDS[code.toUpperCase() as keyof typeof STATE_VIEW_BOUNDS].join(',');
    const raw = await loader({ bbox, zoom });
    const nhdPoints: { lat: number; lon: number }[] = [];
    for (const feature of raw.features) {
      const props = feature.properties;
      if (!props) continue;
      if (!['boat_launch', 'fishing_pier', 'fishing_access', 'coastal_access'].includes(props.kind)) continue;
      const point = locationFromGeometry(feature.geometry);
      if (!point) continue;
      if (accessSpotNeedsNhd(props.kind, props)) nhdPoints.push(point);
    }
    await prefetchNhdSalinity(nhdPoints, memory, 24);

    for (const feature of raw.features) {
      const props = feature.properties;
      if (!props) continue;
      if (!['boat_launch', 'fishing_pier', 'fishing_access', 'coastal_access'].includes(props.kind)) continue;
      const point = locationFromGeometry(feature.geometry);
      if (!point) continue;
      const source = props.sourceNote ?? props.source;
      const outcome = await classifySaltwaterGisSpot(props.kind, props, point.lat, point.lon, memory);
      if (isUncertainSalinity(outcome)) {
        bump(source, 'uncertain');
        uncertainList.push({
          id: String(feature.id),
          name: props.name,
          source,
          reason: outcome.reason,
        });
        continue;
      }
      if (outcome === 'map_only' || outcome === 'not_saltwater_layer') continue;
      if (outcome.class === 'freshwater') bump(source, 'toFresh');
      else bump(source, 'staySalt');
    }
  }

  const gis = await fetchSaltwaterGis();
  const waters = buildSaltwaterGisRows(gis.features).filter((row) => SALTWATER_SPOT_TYPES.has(row.type));
  const { rows } = assembleSaltwaterRows('all', gis.features);

  console.log(
    JSON.stringify(
      {
        bySourceNote: Object.fromEntries(bySource),
        uncertainSample: uncertainList.slice(0, 20),
        uncertainTotal: uncertainList.length,
        saltwaterGisProblems: gis.problems,
        saltwaterSpotRowsAfterFilter: rows.length,
        spotRowsByKind: Object.fromEntries(
          [...waters.reduce((map, row) => {
            map.set(row.type, (map.get(row.type) ?? 0) + 1);
            return map;
          }, new Map<string, number>())],
        ),
        nhdPerSpotNotes: [
          SALTWATER_GIS_SOURCE_NOTES.njPublic,
          SALTWATER_GIS_SOURCE_NOTES.njCloseToHome,
          SALTWATER_GIS_SOURCE_NOTES.ctLaunch,
        ],
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});