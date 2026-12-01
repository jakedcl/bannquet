import type { MountainWfo } from '@/lib/mountain-weather/nws-office';
import type { OfficialMapsBundle } from '@/lib/mountain-weather/official-maps/types';

export type SnowPhysicalElement = 'snowdepth' | 'snowfall' | 'precip' | 'unknown';

export type SnowImageAsset = {
  id: string;
  label: string;
  url: string;
  org: string;
  validTimeLabel: string | null;
};

export type StormReportLine = {
  location: string;
  amount: string;
  amountIn: number | null;
  timeLabel: string;
  provider: string | null;
  isSnow: boolean;
  isLiquid: boolean;
};

export type StormReportProduct = {
  office: MountainWfo;
  productId: string | null;
  title: string | null;
  issuanceTime: string | null;
  parsedLines: StormReportLine[];
  fullText: string;
  parseReliable: boolean;
};

export type IemLsrSnowEvent = {
  id: string;
  valid: string;
  city: string | null;
  county: string | null;
  state: string | null;
  lat: number;
  lon: number;
  magnitude: number | null;
  unit: string | null;
  remark: string | null;
  distanceMi?: number;
};

export type MeasuredSnowBindingKind = 'summit' | 'valley' | 'base' | 'nearby-higher';

export type MeasuredSnowBinding = {
  stationId: string;
  source: 'NOHRSC' | 'IEM_COOP' | 'COCORAHS';
  network: string;
  stationName: string;
  lat: number;
  lon: number;
  stationElevationFt: number | null;
  elevationSource?: string;
  nohrscElevationFt?: number | null;
  epqsElevationFt?: number | null;
  distanceMi: number;
  elevationDiffFt: number | null;
  kind: MeasuredSnowBindingKind;
  element: SnowPhysicalElement;
  bindReason: string;
};

export type SnowGroundField = {
  label: string;
  value: string;
  element: SnowPhysicalElement;
};

export type SnowGroundReading = {
  stationId: string;
  name: string;
  operator: string;
  relay: string | null;
  kind: 'measured' | 'manual';
  distanceMi: number;
  elevationFt: number | null;
  /** Station minus place: negative means the station is lower. */
  elevationDiffFt: number | null;
  observedAt: string | null;
  observedAtEt: string | null;
  ageMinutes: number | null;
  stale: boolean;
  source?: import('@/lib/mountain-weather/stations').StationSource;
  fields: SnowGroundField[];
  href: string | null;
  dedupeKey: string;
};

export type SnowStakeLink = {
  id: string;
  title: string;
  operator: string;
  href: string;
  kind: 'manual-stake' | 'camera';
  note: string | null;
};

export type MeasuredSnowReport = {
  binding: MeasuredSnowBinding;
  reportTimeUtc: string | null;
  reportTimeEt: string | null;
  value: number | null;
  valueDisplay: string;
  units: string;
  windowLabel: string;
  element: SnowPhysicalElement;
  dedupeKey: string;
};

/** WFO “StormTotalSnow.jpg” — NWS winter page event-total snowfall graphic (forecast). */
export type NwsEventTotalSnowGraphic = {
  office: MountainWfo;
  operator: string;
  product: string;
  imageUrl: string;
  winterPageUrl: string;
  issuedAt: string | null;
  validLabel: string | null;
  hazardStatus: string | null;
  fresh: boolean;
};

export type PlaceSnowData = {
  office: MountainWfo;
  wpcImages: SnowImageAsset[];
  nerfcImages: SnowImageAsset[];
  nohrscImages: SnowImageAsset[];
  winterPageUrl: string;
  wssiUrl: string;
  pns: StormReportProduct | null;
  lsrSnow: IemLsrSnowEvent[];
  /** Legacy NOHRSC/CoCoRaHS bindings (kept for sources index). */
  measured: MeasuredSnowReport[];
  onTheGround: SnowGroundReading[];
  stakes: SnowStakeLink[];
  nohrscTableUrl: string | null;
  nohrscTableIssuedAt: string | null;
  eventTotalSnow: NwsEventTotalSnowGraphic | null;
  officialForecastMaps: OfficialMapsBundle;
};
