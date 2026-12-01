import { allMountainPlaces } from '../../src/lib/mountain-weather/places';
import { visibleStationBindings, stationBindingForPlace } from '../../src/lib/mountain-weather/station-bindings';
import { webcamsForPlace } from '../../src/lib/mountain-weather/webcams';
import { sourceBindingForPlace, type PlaceSourceBinding } from '../../src/lib/mountain-weather/source-bindings';
import { snowMeasuredBindingsForPlace } from '../../src/lib/mountain-weather/snow-measured-bindings';
import { snowStakeLinksForPlace } from '../../src/lib/mountain-weather/snow-place-extras';
import { avalancheBindingForPlace } from '../../src/lib/mountain-weather/avalanche-bindings';

function countSource(binding: PlaceSourceBinding | null) {
  if (!binding) return { rec: 0, avg: 0, allLocations: 0, balloon: 0 };
  const rec = Array.isArray(binding.rec) ? binding.rec.length : binding.rec ? 1 : 0;
  const avg = Array.isArray(binding.avg) ? binding.avg.length : binding.avg ? 1 : 0;
  const allLocations = Array.isArray(binding.allLocations) ? binding.allLocations.length : binding.allLocations ? 1 : 0;
  const balloon = binding.balloon ? 1 : 0;
  return { rec, avg, allLocations, balloon };
}

const rows = allMountainPlaces()
  .filter((p) => !p.isBase)
  .map((place) => {
    const src = countSource(sourceBindingForPlace(place.id));
    const stations = visibleStationBindings(place.id).length;
    const webcams = webcamsForPlace(place.id).length;
    const snowMeas = snowMeasuredBindingsForPlace(place.id).length;
    const snowStakes = snowStakeLinksForPlace(place.id).length;
    const avyCenters = avalancheBindingForPlace(place.id)?.centers.length ?? 0;
    const asrc = stationBindingForPlace(place.id)?.asrcTimelapse ? 1 : 0;
    const score =
      stations + webcams + src.rec + src.avg + src.allLocations + src.balloon + snowMeas + snowStakes + avyCenters + asrc;
    return {
      id: place.id,
      name: place.name,
      state: place.state.toUpperCase(),
      section: place.sectionTitle,
      stations,
      webcams,
      ...src,
      snowMeas,
      snowStakes,
      avy: avyCenters,
      asrc,
      score,
    };
  })
  .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));

console.log(JSON.stringify({ top: rows.slice(0, 20), total: rows.length }, null, 0));