import { allMountainPlacesFromFiles } from '../../src/lib/mountain-weather/places-from-files';
import { hubPlaceShortcutsByState, placeCoverageScore } from '../../src/lib/mountain-weather/place-coverage-score';

async function main() {
  const rows = (await Promise.all(
    allMountainPlacesFromFiles()
      .filter((p) => !p.isBase)
      .map(async (place) => ({
        id: place.id,
        name: place.name,
        score: await placeCoverageScore(place.id),
      })),
  )).sort((a, b) => b.score - a.score);

  console.log(JSON.stringify({ top: rows.slice(0, 20), shortcuts: await hubPlaceShortcutsByState(), total: rows.length }));
}

void main();