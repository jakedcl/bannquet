import type { StationSource } from '@/lib/mountain-weather/stations';

/** Where a station's reading can be checked at the source, and who the source is. */
export function stationSourceLink(input: {
  source?: StationSource;
  stationId: string;
  sourceUrl?: string;
  /** Observers and road stations: the state (names the IEM network VT_COOP, or the state DOT). */
  state?: string;
}): { label: string; full: string; href: string } {
  const id = encodeURIComponent(input.stationId);
  switch (input.source) {
    case 'MWO':
      return {
        label: 'MW Mesonet',
        full: 'Mount Washington Observatory Regional Mesonet',
        href: `https://xmountwashington.appspot.com/api/v2/stations/${id}/latest`,
      };
    case 'NYSM':
      return {
        label: 'NY Mesonet',
        full: 'New York State Mesonet',
        href: `https://api.nysmesonet.org/data/dynserv/exportsite/csv/nysm/${id.toLowerCase()}/latest`,
      };
    case 'OBSERVER': {
      const coopId = input.stationId.replace(/^COOP-/, '');
      return {
        label: 'Observer',
        full: 'NWS cooperative observer, via the Iowa Environmental Mesonet',
        href: `https://mesonet.agron.iastate.edu/sites/site.php?station=${encodeURIComponent(coopId)}&network=${input.state ?? 'NY'}_COOP`,
      };
    }
    case 'COMPASS': {
      const operator = { NH: 'NHDOT', VT: 'VTrans', ME: 'MaineDOT' }[input.state ?? ''] ?? 'State DOT';
      const full = { NH: 'New Hampshire Department of Transportation', VT: 'Vermont Agency of Transportation', ME: 'Maine Department of Transportation' }[input.state ?? ''] ?? 'State department of transportation';
      return {
        label: operator,
        full: `${full} road weather station, via New England Compass`,
        href: input.sourceUrl ?? 'https://nec-por.ne-compass.com/NEC.XmlDataPortal/api/c2c',
      };
    }
    case 'AMBIENT':
      return {
        label: 'Mad River Glen',
        full: 'Mad River Glen (public Ambient Weather station)',
        href: input.sourceUrl ?? 'https://www.madriverglen.com/weather/',
      };
    case 'RESORT': {
      const killington = input.stationId.startsWith('KILL-');
      return {
        label: killington ? 'Killington' : 'Sugarbush',
        full: killington ? 'Killington Resort mountain report' : 'Sugarbush Resort webcams',
        href: input.sourceUrl ?? (killington ? 'https://www.killington.com/mountain-report' : 'https://sugarbush.com/mountain/webcams'),
      };
    }
    case 'ASRC':
      return {
        label: 'UAlbany ASRC',
        full: 'Atmospheric Sciences Research Center, University at Albany',
        href: input.sourceUrl ?? 'https://whiteface.asrc.albany.edu/',
      };
    case 'WEATHERLINK':
      return {
        label: 'Saddleback',
        full: 'Saddleback Maine, public WeatherLink station',
        href: input.sourceUrl ?? 'https://www.saddlebackmaine.com/mountain-report/snow--weather',
      };
    case 'NOHRSC':
      return {
        label: 'NOHRSC',
        full: 'NOAA National Operational Hydrologic Remote Sensing Center snow table',
        href: input.sourceUrl ?? 'https://www.nohrsc.noaa.gov/nsa/reports.html?region=Northeast&var=snowdepth',
      };
    case 'COCORAHS':
      return {
        label: 'CoCoRaHS',
        full: 'Community Collaborative Rain, Hail and Snow Network',
        href: 'https://www.cocorahs.org/',
      };
    case 'NRCS':
      return {
        label: 'NRCS SCAN',
        full: 'USDA NRCS Soil Climate Analysis Network',
        href: input.sourceUrl ?? 'https://wcc.sc.egov.usda.gov/',
      };
    case 'NWS_HYD':
      return {
        label: 'NWS BTV',
        full: 'National Weather Service Burlington hydrologic summary (snow stake)',
        href: input.sourceUrl ?? 'https://www.weather.gov/btv/',
      };
    default:
      return {
        label: 'NWS',
        full: 'National Weather Service',
        href: `https://www.weather.gov/wrh/timeseries?site=${id}`,
      };
  }
}

/** "24 min", "2 h 24 min", "1 d 3 h". */
export function elapsedText(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
  return `${Math.floor(minutes / 1440)} d ${Math.floor((minutes % 1440) / 60)} h`;
}

export function stationPagePath(stationId: string): string {
  return `/weather/stations/${encodeURIComponent(stationId)}`;
}

/**
 * The raw `<id>` of a `/weather/stations/<id>` path, or null for any other path.
 * `src/proxy.ts` checks it before rendering: `src/app/weather/loading.tsx` starts the
 * response streaming, so a `notFound()` inside the page could only send a 200.
 */
export function stationPageParamFromPath(pathname: string): string | null {
  const match = /^\/weather\/stations\/([^/]+)\/?$/.exec(pathname);
  return match ? match[1] : null;
}
