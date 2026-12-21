/** Mountain browse sections in `config/mountain-weather/places.json` for the Adirondacks. */
const ADIRONDACK_SECTION_IDS = new Set([
  'adirondack-high-peaks',
  'northern-adirondacks',
  'central-southern-adirondacks',
]);

export const ADK_AVY_OBSERVATIONS_URL = 'https://adkavy.org';

export function placeIsInAdirondacks(sectionId: string): boolean {
  return ADIRONDACK_SECTION_IDS.has(sectionId);
}