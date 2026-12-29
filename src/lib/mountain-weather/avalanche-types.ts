export type AvalancheCenterId = 'MWAC' | 'NYSAC';

export type AvalancheMapLayerFeature = {
  productId: number;
  zoneName: string;
  centerId: AvalancheCenterId;
  centerName: string;
  offSeason: boolean;
  travelAdvice: string | null;
  dangerLabel: string | null;
  dangerLevel: number | null;
  link: string | null;
  startDate: string | null;
  endDate: string | null;
  state: string | null;
};

export type AvalancheDangerBand = {
  /** "Upper elevations", "Middle elevations" or "Lower elevations". The centers do not publish the feet. */
  name: string | null;
  danger: string | null;
  dangerLevel: number | null;
  color: string | null;
  /** `current` (the day it was issued for) or `tomorrow`. */
  validDay: string | null;
};

export type AvalancheProblem = {
  problemType: string | null;
  name: string | null;
  likelihood: string | null;
  size: string | null;
  comment: string | null;
  aspects: string[];
  elevations: string[];
  roseData: unknown;
};

export type AvalancheProductBundle = {
  centerId: AvalancheCenterId;
  /** Map-layer zone id (used in the product query URL). */
  productId: number;
  /** Bulletin id from the product JSON when present. */
  bulletinId: number | null;
  zoneName: string | null;
  productType: string | null;
  author: string | null;
  offSeason: boolean;
  publishedTime: string | null;
  expiresTime: string | null;
  lastKnownIssued: string | null;
  bottomLine: string | null;
  hazardDiscussion: string | null;
  discussion: string | null;
  travelAdvice: string | null;
  dangerLabel: string | null;
  dangerLevel: number | null;
  dangerBands: AvalancheDangerBand[];
  problems: AvalancheProblem[];
  weatherData: Record<string, unknown> | null;
  observations: Record<string, unknown> | null;
  extraTopLevel: { key: string; value: unknown }[];
  forecastZone: unknown;
  link: string | null;
  /** NAC `warning.product` when the center issues an avalanche warning product. */
  warningProduct: unknown | null;
  mapLayer: AvalancheMapLayerFeature;
};