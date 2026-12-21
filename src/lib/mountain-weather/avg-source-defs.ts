import type { SourceDef } from '@/lib/mountain-weather/source-types';

/** AVG office source metadata (safe for client components — no registry barrel). */
export const NWS_AVG_BTV_DEF: SourceDef = {
  id: 'nws-btv-avg',
  org: 'National Weather Service Burlington',
  kind: 'forecast',
  terms: 'reuse-ok',
  url: 'https://api.weather.gov/products/types/AVG/locations/BTV',
  ttlSeconds: 1800,
  expectedEveryHours: 12,
  season: 'winter',
};

export const NWS_AVG_GYX_DEF: SourceDef = {
  id: 'nws-gyx-avg',
  org: 'National Weather Service Gray',
  kind: 'forecast',
  terms: 'reuse-ok',
  url: 'https://api.weather.gov/products/types/AVG/locations/GYX',
  ttlSeconds: 1800,
  expectedEveryHours: 12,
  season: 'winter',
};