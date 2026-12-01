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

/** Short place names for office dropdowns. */
export const OFFICE_DROPDOWN_LABELS: Record<ErhWfo, string> = {
  BTV: 'Burlington (BTV)',
  ALY: 'Albany (ALY)',
  GYX: 'Gray (GYX)',
  CAR: 'Caribou (CAR)',
  BOX: 'Boston (BOX)',
  OKX: 'New York (OKX)',
  BGM: 'Binghamton (BGM)',
  BUF: 'Buffalo (BUF)',
  PHI: 'Mount Holly (PHI)',
};

export function nwsOfficeOrg(office: ErhWfo): string {
  return NWS_OFFICE_NAMES[office];
}

export function nwsWinterPageUrl(office: string): string {
  return `https://www.weather.gov/winter?sid=${office.toUpperCase()}`;
}

export function isErhWfo(code: string): code is ErhWfo {
  return (ERH_WFO_CODES as readonly string[]).includes(code.toUpperCase());
}

export function defaultOfficeForPlace(office: string | undefined): ErhWfo {
  const up = office?.toUpperCase() ?? 'BTV';
  return isErhWfo(up) ? up : 'BTV';
}