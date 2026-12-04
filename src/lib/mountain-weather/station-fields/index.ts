import type { StationSource } from '@/lib/mountain-weather/stations';
import { parseAmbientStation } from './ambient';
import { parseAsrcStation } from './asrc';
import { parseCoopStation } from './coop';
import { parseMwoStation } from './mwo';
import { parseNwsStation } from './nws';
import { parseNysmStation } from './nysm';
import type { ParsedStation } from './types';
import { omitImplausibleWindFields } from '@/lib/mountain-weather/wind-plausibility';
import { parseWeatherLinkStation } from './weatherlink';

export * from './types';

/** `extra` is the source's optional second response: the NWS station record, or the NYS Mesonet station-list entry. */
function withPlausibleWind(parsed: ParsedStation): ParsedStation {
  const { fields, rejected } = omitImplausibleWindFields(parsed.fields);
  return { ...parsed, fields, ignored: [...parsed.ignored, ...rejected] };
}

export function parseStationResponse(source: StationSource, text: string, extra?: string | null): ParsedStation {
  switch (source) {
    case 'NWS':
      return withPlausibleWind(parseNwsStation(text, extra));
    case 'MWO':
      return withPlausibleWind(parseMwoStation(text));
    case 'NYSM':
      return withPlausibleWind(parseNysmStation(text, extra));
    case 'WEATHERLINK':
      return withPlausibleWind(parseWeatherLinkStation(text));
    case 'ASRC':
      return withPlausibleWind(parseAsrcStation(text));
    case 'AMBIENT':
      return withPlausibleWind(parseAmbientStation(text));
    case 'OBSERVER':
      return withPlausibleWind(parseCoopStation(text));
    case 'RESORT':
      // Resort pages are read per station with parseKillingtonStation; there is no whole-page parser.
      throw new Error('Resort stations are parsed by their own function');
    case 'COMPASS':
      // A Compass record needs the feed's corrected report time; see parseCompassStation.
      throw new Error('Road stations are parsed by their own function');
    case 'NOHRSC':
    case 'COCORAHS':
    case 'NRCS':
    case 'NWS_HYD':
      throw new Error('Snow-depth stations are loaded from the conditions loader');
    default: {
      const _exhaustive: never = source;
      throw new Error(`Unknown station source: ${String(_exhaustive)}`);
    }
  }
}
