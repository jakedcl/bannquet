import regionMap from '../../config/mountain-weather/region-map.json';
import { OPENFREEMAP_STYLE_URL } from '@/lib/maps/map';

const BUTTON_TONES = ['default', 'yellow', 'orange', 'pink', 'blue', 'green', 'purple'] as const;

export type ButtonTone = (typeof BUTTON_TONES)[number];

export type MapRegionConfig = {
  center: [number, number];
  bounds: [[number, number], [number, number]];
  style: string;
};

export type RegionCode = string;

type RegionConfig = {
  code: string;
  label: string;
  buttonTone: ButtonTone;
  map: MapRegionConfig;
};

function isButtonTone(value: unknown): value is ButtonTone {
  return typeof value === 'string' && (BUTTON_TONES as readonly string[]).includes(value);
}

function readPair(value: unknown, label: string): [number, number] {
  if (!Array.isArray(value) || value.length !== 2 || value.some((item) => typeof item !== 'number')) {
    throw new Error(`Weather region config: ${label} must be a [lon, lat] pair`);
  }
  return [value[0], value[1]];
}

function loadRegions(raw: unknown): { defaultRegion: string; regions: RegionConfig[] } {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Weather region config must be an object');
  }
  const config = raw as {
    defaultRegion?: unknown;
    mapStyle?: unknown;
    regions?: unknown;
  };
  if (!Array.isArray(config.regions) || config.regions.length === 0) {
    throw new Error('Weather region config needs at least one region');
  }

  const mapStyle = typeof config.mapStyle === 'string' && config.mapStyle.length > 0
    ? config.mapStyle
    : OPENFREEMAP_STYLE_URL;

  const regions: RegionConfig[] = config.regions.map((entry, index) => {
    if (!entry || typeof entry !== 'object') {
      throw new Error(`Weather region ${index} is not an object`);
    }
    const region = entry as Record<string, unknown>;
    if (typeof region.code !== 'string' || typeof region.label !== 'string') {
      throw new Error(`Weather region ${index} needs a code and label`);
    }
    if (!isButtonTone(region.buttonTone)) {
      throw new Error(`Weather region ${region.code} has an unknown buttonTone`);
    }
    const map = region.map as { center?: unknown; bounds?: unknown } | undefined;
    if (!map || !Array.isArray(map.bounds) || map.bounds.length !== 2) {
      throw new Error(`Weather region ${region.code} needs map.center and map.bounds`);
    }

    return {
      code: region.code,
      label: region.label,
      buttonTone: region.buttonTone,
      map: {
        center: readPair(map.center, `${region.code} center`),
        bounds: [readPair(map.bounds[0], `${region.code} bounds[0]`), readPair(map.bounds[1], `${region.code} bounds[1]`)],
        style: mapStyle,
      },
    };
  });

  const codes = new Set<string>();
  for (const region of regions) {
    if (codes.has(region.code)) {
      throw new Error(`Duplicate weather region code: ${region.code}`);
    }
    codes.add(region.code);
  }

  const defaultRegion = typeof config.defaultRegion === 'string' ? config.defaultRegion : regions[0].code;
  if (!codes.has(defaultRegion)) {
    throw new Error(`defaultRegion "${defaultRegion}" is not in the weather region list`);
  }

  return { defaultRegion, regions };
}

const loaded = loadRegions(regionMap);

export const REGIONS: RegionCode[] = loaded.regions.map((region) => region.code);
export const DEFAULT_REGION: RegionCode = loaded.defaultRegion;
export const REGION_STORAGE_KEY = 'bnqt-active-region';

export const REGION_LABELS: Record<string, string> = Object.fromEntries(
  loaded.regions.map((region) => [region.code, region.label]),
);

export const REGION_OPTIONS = loaded.regions.map((region) => ({
  code: region.code,
  label: region.label,
  buttonTone: region.buttonTone,
}));

export const REGION_MAP_CONFIG: Record<string, MapRegionConfig> = Object.fromEntries(
  loaded.regions.map((region) => [region.code, region.map]),
);

export const isRegionCode = (value: string | null | undefined): value is RegionCode => {
  return !!value && REGIONS.includes(value);
};