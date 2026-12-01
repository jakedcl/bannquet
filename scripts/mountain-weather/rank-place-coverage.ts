import { hubPlaceShortcutsByState, placeCoverageScore } from '../../src/lib/mountain-weather/place-coverage-score';
import { allMountainPlaces } from '../../src/lib/mountain-weather/places';

const rows = allMountainPlaces()
  .filter((p) => !p.isBase)
  .map((place) => ({
    id: place.id,
    name: place.name,
    state: place.state.toUpperCase(),
    section: place.sectionTitle,
    score: placeCoverageScore(place.id),
  }))
  .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));

console.log(JSON.stringify({ top: rows.slice(0, 20), shortcuts: hubPlaceShortcutsByState(), total: rows.length }));