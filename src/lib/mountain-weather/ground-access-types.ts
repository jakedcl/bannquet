import type { SourceResult } from '@/lib/mountain-weather/source-types';
import type { MoreSourceLink } from '@/lib/mountain-weather/more-sources';
import type { AirNowPlaceObservation } from '@/lib/mountain-weather/parse/airnow-data';

export type GroundLink = MoreSourceLink & { id: string };

export type CountyDroughtRow = {
  fips: string;
  county: string;
  state: string;
  validStart: string;
  validEnd: string;
  mapDate: string;
  dominant: 'None' | 'D0' | 'D1' | 'D2' | 'D3' | 'D4';
  nonePct: number;
  d0Pct: number;
  d1Pct: number;
  d2Pct: number;
  d3Pct: number;
  d4Pct: number;
};

export type PlaceGroundData = {
  landLinks: GroundLink[];
  drought: SourceResult<CountyDroughtRow | null>;
  airNow: SourceResult<AirNowPlaceObservation | null>;
  airQualityNote: string;
  airNowLink: string;
  airNowKeyConfigured: boolean;
};