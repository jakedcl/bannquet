import { PLACE_ID_ALIASES, STATE_CODES, STATE_SLUGS } from './slugs';

type Redirect = {
  source: string;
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

  // Everything else under the old prefix moves across unchanged.
  out.push(
    { source: '/mountain-weather', destination: '/weather', permanent: true },
    { source: '/mountain-weather/:path*', destination: '/weather/:path*', permanent: true },
  );

  return out;
}
