import { PLACE_ID_ALIASES, STATE_CODES, STATE_SLUGS } from './slugs';

type Redirect = {
  source: string;
  has?: Array<{ type: 'query'; key: string; value?: string }>;
  destination: string;
  permanent: boolean;
};

function statePlacesRedirects(code: (typeof STATE_CODES)[number]): Redirect[] {
  const slug = STATE_SLUGS[code];
  const base = `/places?state=${code}`;
  return [
    { source: `/mountain-weather/${code}`, destination: base, permanent: true },
    { source: `/mountain-weather/${code}/:section`, destination: `${base}&region=:section`, permanent: true },
    { source: `/mountain-weather/${code}/:section/:place`, destination: '/places/:place', permanent: true },
    { source: `/weather/${slug}`, destination: base, permanent: true },
    { source: `/weather/${slug}/:section`, destination: `${base}&region=:section`, permanent: true },
    { source: `/weather/${slug}/:section/:place`, destination: '/places/:place', permanent: true },
    { source: `/weather/${code}`, destination: base, permanent: true },
    { source: `/weather/${code}/:section`, destination: `${base}&region=:section`, permanent: true },
    { source: `/weather/${code}/:section/:place`, destination: '/places/:place', permanent: true },
  ];
}

/** Permanent redirects from legacy mountain URLs and `/weather/:state` shims to `/places`. */
export function mountainWeatherRedirects(): Redirect[] {
  const out: Redirect[] = [];

  for (const code of STATE_CODES) {
    out.push(...statePlacesRedirects(code));
  }

  for (const [oldId, newId] of Object.entries(PLACE_ID_ALIASES)) {
    for (const code of STATE_CODES) {
      const slug = STATE_SLUGS[code];
      out.push(
        { source: `/mountain-weather/${slug}/:section/${oldId}`, destination: `/places/${newId}`, permanent: true },
        { source: `/mountain-weather/${code}/:section/${oldId}`, destination: `/places/${newId}`, permanent: true },
        { source: `/weather/${slug}/:section/${oldId}`, destination: `/places/${newId}`, permanent: true },
        { source: `/weather/${code}/:section/${oldId}`, destination: `/places/${newId}`, permanent: true },
      );
    }
  }

  for (const [from, to] of [
    ['live|measured|snow', 'now'],
    ['maps', 'radar'],
  ] as const) {
    out.push({
      source: '/weather/:state/:section/:place',
      has: [{ type: 'query', key: 'tab', value: from }],
      destination: `/places/:place?tab=${to}`,
      permanent: true,
    });
    out.push({
      source: '/places/:place',
      has: [{ type: 'query', key: 'tab', value: from }],
      destination: `/places/:place?tab=${to}`,
      permanent: true,
    });
  }

  out.push(
    { source: '/weather/maine/mahoosucs-bigelow', destination: '/places?state=me&region=western-maine', permanent: true },
    { source: '/weather/maine/mahoosucs-bigelow/:place', destination: '/places/:place', permanent: true },
    { source: '/mountain-weather/maine/mahoosucs-bigelow', destination: '/places?state=me&region=western-maine', permanent: true },
    { source: '/mountain-weather/maine/mahoosucs-bigelow/:place', destination: '/places/:place', permanent: true },
  );

  out.push(
    { source: '/mountain-weather', destination: '/weather', permanent: true },
    { source: '/mountain-weather/:path*', destination: '/weather/:path*', permanent: true },
  );

  return out;
}