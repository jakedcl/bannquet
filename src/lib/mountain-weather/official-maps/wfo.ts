/** Northeast WFOs used for ERH GIS and extended storm-total graphics. */
export const ERH_WFO_CODES = ['BTV', 'ALY', 'GYX', 'CAR', 'BOX', 'OKX', 'BGM', 'BUF', 'PHI'] as const;

export type ErhWfo = (typeof ERH_WFO_CODES)[number];

const NWS_OFFICE_NAMES: Record<ErhWfo, string> = {
  BTV: 'National Weather Service Burlington',
  ALY: 'National Weather Service Albany',
  GYX: 'National Weather Service Gray',
  CAR: 'National Weather Service Caribou',
  BOX: 'National Weather Service Boston',
  OKX: 'National Weather Service New York',
  BGM: 'National Weather Service Binghamton',
  BUF: 'National Weather Service Buffalo',
  PHI: 'National Weather Service Mount Holly',
};

export function nwsOfficeOrg(office: ErhWfo): string {
  return NWS_OFFICE_NAMES[office];
}

export function nwsWinterPageUrl(office: string): string {
  return `https://www.weather.gov/winter?sid=${office.toUpperCase()}`;
}