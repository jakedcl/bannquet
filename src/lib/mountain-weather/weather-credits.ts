import { webcamCatalog } from '@/lib/catalog/load-webcams.server';

export type WeatherCreditKind = 'measured' | 'manual';

export type WeatherCreditEntry = {
  id: string;
  operator: string;
  href: string;
  kind: WeatherCreditKind;
  /** When Bannquet does not read the operator directly (relay). */
  route: string | null;
  about: string;
};

/** Station and forecast data operators (from docs/internal and station config). */
export const WEATHER_STATION_CREDITS: WeatherCreditEntry[] = [
  {
    id: 'nws-asos',
    operator: 'National Weather Service',
    href: 'https://www.weather.gov/',
    kind: 'measured',
    route: 'Automated airport and mountain sensors published on api.weather.gov',
    about: 'ASOS, AWOS and federal sensors. Bannquet matches each reading to the physical station.',
  },
  {
    id: 'mwo',
    operator: 'Mount Washington Observatory',
    href: 'https://mountwashington.org/',
    kind: 'measured',
    route: null,
    about: 'Observatory mesonet stations across the White Mountains.',
  },
  {
    id: 'nysm',
    operator: 'New York State Mesonet',
    href: 'https://www.nysmesonet.org/',
    kind: 'measured',
    route: null,
    about: 'University-owned mesonet across New York, including Adirondack and Catskill sites.',
  },
  {
    id: 'asrc',
    operator: 'University at Albany Atmospheric Sciences Research Center',
    href: 'https://whiteface.asrc.albany.edu/',
    kind: 'measured',
    route: null,
    about: 'Whiteface summit weather station and summit camera timelapse.',
  },
  {
    id: 'saddleback',
    operator: 'Saddleback Maine',
    href: 'https://www.saddlebackmaine.com/mountain-report/snow--weather',
    kind: 'measured',
    route: 'Public WeatherLink share pages',
    about: 'Summit and top-of-mountain WeatherLink stations the resort publishes.',
  },
  {
    id: 'mrg',
    operator: 'Mad River Glen',
    href: 'https://www.madriverglen.com/weather/',
    kind: 'measured',
    route: 'Public Ambient Weather device pages',
    about: 'Base, Birdcage and mid-mountain Ambient Weather stations on the resort weather page.',
  },
  {
    id: 'killington',
    operator: 'Killington Resort',
    href: 'https://www.killington.com/mountain-report',
    kind: 'measured',
    route: null,
    about: 'On-mountain temperatures listed on the resort mountain report.',
  },
  {
    id: 'coop',
    operator: 'NWS cooperative observers',
    href: 'https://www.weather.gov/coop/',
    kind: 'manual',
    route: 'Iowa Environmental Mesonet (IEM)',
    about: 'Volunteers who report snow and precipitation once a day.',
  },
  {
    id: 'vtrans',
    operator: 'Vermont Agency of Transportation',
    href: 'https://newengland511.org/',
    kind: 'measured',
    route: 'New England Compass',
    about: 'Road weather stations beside Vermont highways.',
  },
  {
    id: 'nhdot',
    operator: 'New Hampshire Department of Transportation',
    href: 'https://newengland511.org/',
    kind: 'measured',
    route: 'New England Compass',
    about: 'Road weather stations beside New Hampshire highways.',
  },
  {
    id: 'mainedot',
    operator: 'Maine Department of Transportation',
    href: 'https://newengland511.org/',
    kind: 'measured',
    route: 'New England Compass',
    about: 'Road weather stations beside Maine highways.',
  },
];

/** One row per webcam operator in config (details per camera on /weather/webcams). */
export async function weatherWebcamCredits(): Promise<WeatherCreditEntry[]> {
  const byOperator = new Map<string, WeatherCreditEntry>();
  for (const cam of await webcamCatalog()) {
    if (byOperator.has(cam.operator)) continue;
    byOperator.set(cam.operator, {
      id: `webcam-${cam.id}`,
      operator: cam.operator,
      href: cam.viewUrl,
      kind: cam.kind,
      route: cam.id === 'new-england-511-cameras' ? 'New England Compass' : null,
      about: cam.hostCredit ? `${cam.about} Host: ${cam.hostCredit}.` : cam.about,
    });
  }
  return [...byOperator.values()].sort((a, b) => a.operator.localeCompare(b.operator));
}

export async function weatherCredits() {
  return { stations: WEATHER_STATION_CREDITS, webcams: await weatherWebcamCredits() };
}