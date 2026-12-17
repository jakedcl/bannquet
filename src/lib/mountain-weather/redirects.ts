import { PLACE_ID_ALIASES, STATE_CODES, STATE_SLUGS } from './slugs';

type Redirect = {
  source: string;
  has?: Array<{ type: 'query'; key: string; value?: string }>;
  destination: string;
  permanent: boolean;
};

/** Permanent redirects from the old /mountain-weather URLs, short state codes and renamed place slugs. */
export function mountainWeatherRedirects(): Redirect[] {
  const out: Redirect[] = [];

  for (const code of STATE_CODES) {
    const slug = STATE_SLUGS[code];
    out.push(
      { source: `/mountain-weather/${code}`, destination: `/weather/${slug}`, permanent: true },
      { source: `/mountain-weather/${code}/:section`, destination: `/weather/${slug}/:section`, permanent: true },
      { source: `/mountain-weather/${code}/:section/:place`, destination: `/weather/${slug}/:section/:place`, permanent: true },
    );
  }

  for (const [oldId, newId] of Object.entries(PLACE_ID_ALIASES)) {
    for (const code of STATE_CODES) {
      const slug = STATE_SLUGS[code];
      out.push(
        { source: `/mountain-weather/${slug}/:section/${oldId}`, destination: `/weather/${slug}/:section/${newId}`, permanent: true },
        { source: `/mountain-weather/${code}/:section/${oldId}`, destination: `/weather/${slug}/:section/${newId}`, permanent: true },
      );
    }
  }

  // The old place-page tab names: Live, Measured and Snow became the Now tab, and Maps became Radar.
  for (const [from, to] of [['live|measured|snow', 'now'], ['maps', 'radar']]) {
    out.push({
      source: '/weather/:state/:section/:place',
      has: [{ type: 'query', key: 'tab', value: from }],
      destination: `/weather/:state/:section/:place?tab=${to}`,
      permanent: true,
    });
  }

  out.push(
    { source: '/weather/maine/mahoosucs-bigelow', destination: '/weather/maine/western-maine', permanent: true },
    { source: '/weather/maine/mahoosucs-bigelow/:place', destination: '/weather/maine/western-maine/:place', permanent: true },
    { source: '/mountain-weather/maine/mahoosucs-bigelow', destination: '/weather/maine/western-maine', permanent: true },
    { source: '/mountain-weather/maine/mahoosucs-bigelow/:place', destination: '/weather/maine/western-maine/:place', permanent: true },
  );

  // Everything else under the old prefix moves across unchanged.
  out.push(
    { source: '/mountain-weather', destination: '/weather', permanent: true },
    { source: '/mountain-weather/:path*', destination: '/weather/:path*', permanent: true },
  );

  return out;
}
