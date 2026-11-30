import type { ConditionsSource } from '@/lib/mountain-weather/conditions-stations';

/** Where a station's reading can be checked at the source, and who the source is. */
export function stationSourceLink(input: {
  source?: ConditionsSource;
  stationId: string;
  sourceUrl?: string;
  /** Observers only: the state, which names the IEM network (VT_COOP). */
  state?: string;
}): { label: string; full: string; href: string } {
  const id = encodeURIComponent(input.stationId);
  switch (input.source) {
    case 'MWO':
      return {
        label: 'Observatory',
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
