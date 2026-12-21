/** Official product titles and one-line honesty copy keyed by catalog product id. */
export type CatalogHonesty = {
  officialProductName: string;
  description: string;
};

export const CATALOG_HONESTY: Record<string, CatalogHonesty> = {
  'nws-event-total-snow': {
    officialProductName: 'Event Total Snow',
    description: 'Forecast storm-total snowfall for the local WFO area, not measured snowfall on the ground.',
  },
  'nws-event-total-ice': {
    officialProductName: 'Event Total Ice',
    description: 'Forecast storm-total ice accumulation for the local WFO area, not observed ice thickness.',
  },
  'erh-gis-snow': {
    officialProductName: 'GIS Snowfall Forecast',
    description: 'Eastern Region gridded snowfall forecast graphic for the selected WFO, not a ground observation.',
  },
  'erh-gis-ice': {
    officialProductName: 'GIS Ice Forecast',
    description: 'Eastern Region gridded ice accumulation forecast for the selected WFO, not measured ice.',
  },
  'ndfd-office-snowamt': {
    officialProductName: 'NDFD Snow Amount',
    description: 'Digital forecast database snow amount for the selected WFO, not measured snowfall.',
  },
  'erh-gis-qpf': {
    officialProductName: 'GIS QPF',
    description: 'Eastern Region liquid precipitation forecast (QPF) for the selected WFO, not snowfall depth.',
  },
  'ndfd-ne-snowamt': {
    officialProductName: 'NDFD Snow Amount',
    description: 'Northeast sector NDFD snow amount for the chosen forecast period, not observed snow depth.',
  },
  'ndfd-ne-windgust': {
    officialProductName: 'NDFD Wind Gust',
    description: 'Northeast sector NDFD peak wind gust forecast for the chosen period, not a wind observation.',
  },
  'ndfd-ne-windspd': {
    officialProductName: 'NDFD Wind Speed',
    description: 'Northeast sector NDFD sustained wind speed forecast for the chosen period, not measured wind.',
  },
  'ndfd-ne-qpf': {
    officialProductName: 'NDFD QPF',
    description: 'Northeast sector NDFD liquid precipitation amount for the chosen period, not snowfall.',
  },
  'ndfd-ne-mint': {
    officialProductName: 'NDFD Minimum Temperature',
    description: 'Northeast sector NDFD minimum air temperature forecast for the chosen period, not a station reading.',
  },
  'ndfd-ne-maxt': {
    officialProductName: 'NDFD Maximum Temperature',
    description: 'Northeast sector NDFD maximum air temperature forecast for the chosen period, not a station reading.',
  },
  'ndfd-ne-wx': {
    officialProductName: 'NDFD Weather Type',
    description: 'Northeast sector NDFD categorical weather type for the chosen period, not radar or satellite imagery.',
  },
  'wpc-wssi-ne': {
    officialProductName: 'Winter Storm Severity Index',
    description: 'WPC winter storm severity index for the Northeast, a forecast impact index, not measured snowfall.',
  },
  'ndfd-ne-iceaccum': {
    officialProductName: 'NDFD Ice Accumulation',
    description: 'Northeast sector NDFD ice accumulation forecast for the chosen period, not measured ice.',
  },
  'goes19-ne-goes-wv08': {
    officialProductName: 'GOES-19 Band 8',
    description: 'Current GOES-19 upper-level water vapor for the Northeast, a satellite depiction, not model QPF.',
  },
  'wpc-ne-surface': {
    officialProductName: 'WPC Surface Analysis',
    description: 'Weather Prediction Center Northeast surface analysis, not radar reflectivity.',
  },
  'opc-atlantic-surface': {
    officialProductName: 'OPC Atlantic Surface Analysis',
    description: 'Ocean Prediction Center west Atlantic surface analysis, not inland snowfall.',
  },
  'coastwatch-ne-sst': {
    officialProductName: 'Sea Surface Temperature',
    description: 'NOAA CoastWatch blended sea surface temperature near the Northeast coast, not air temperature.',
  },
  'wpc-wssi-wfo': {
    officialProductName: 'Winter Storm Severity Index',
    description: 'WPC winter storm severity index for the selected NWS forecast office area, a forecast impact index, not measured snowfall.',
  },
  'nws-btv-winter-hazards': {
    officialProductName: 'Winter Hazards',
    description: 'Burlington WFO winter hazard outlook graphic, not a storm-total snow map.',
  },
  'nws-car-storm-northwoods': {
    officialProductName: 'Storm Total Snow',
    description: 'Caribou WFO event snowfall graphic for the North Woods area, not measured depth.',
  },
  'nws-car-storm-greenville': {
    officialProductName: 'Storm Total Snow',
    description: 'Caribou WFO event snowfall graphic for the Greenville area, not measured depth.',
  },
  'nws-car-storm-bangor': {
    officialProductName: 'Storm Total Snow',
    description: 'Caribou WFO event snowfall graphic for the Bangor area, not measured depth.',
  },
  'nws-car-min-wind-chill': {
    officialProductName: 'Minimum Wind Chill',
    description: 'Caribou WFO minimum wind chill forecast graphic, not air temperature alone.',
  },
  'car-rec-baxter_sky1': {
    officialProductName: 'Recreation Forecast',
    description: 'Caribou WFO sky cover forecast for Baxter State Park, not radar or satellite.',
  },
  'car-rec-acadia_sky1': {
    officialProductName: 'Recreation Forecast',
    description: 'Caribou WFO sky cover forecast for Acadia, not radar or satellite.',
  },
  'goes19-ne-goes-sandwich': {
    officialProductName: 'GOES-19 Sandwich Imagery',
    description: 'Current GOES-19 Northeast sector sandwich satellite image, not a forecast map.',
  },
  'goes19-ne-goes-ir13': {
    officialProductName: 'GOES-19 Band 13',
    description: 'Current GOES-19 clean longwave IR (band 13) for the Northeast, not a surface analysis.',
  },
  'goes19-ne-goes-airmass': {
    officialProductName: 'GOES-19 Air Mass',
    description: 'Current GOES-19 air mass RGB for the Northeast, a satellite depiction, not model output.',
  },
  'goes19-ne-goes-fire': {
    officialProductName: 'GOES-19 Fire Temperature',
    description: 'Current GOES-19 fire temperature RGB for the Northeast, not precipitation or snowfall.',
  },
  'nerfc-ice-thickness': {
    officialProductName: 'River Ice Thickness',
    description: 'NERFC river ice thickness analysis for today, not inland snow depth.',
  },
  'nerfc-nohrsc-sd': {
    officialProductName: 'NOHRSC Snow Depth',
    description: 'NOHRSC snow depth analysis (high contrast), a modeled field, not a single-station ruler reading.',
  },
  'nerfc-nohrsc-swe': {
    officialProductName: 'NOHRSC Snow Water Equivalent',
    description: 'NOHRSC snow water equivalent analysis, a modeled estimate, not a snow pillow gauge.',
  },
  'nerfc-melt-total': {
    officialProductName: 'Snowmelt Total',
    description: 'NERFC cumulative snowmelt analysis, not liquid precipitation forecast or QPF.',
  },
  'car-rec-acadia_waveheight1': {
    officialProductName: 'Recreation Forecast',
    description: 'Caribou WFO wave height forecast for Acadia waters, not inland snowfall.',
  },
  'wpc-wssi-conus': {
    officialProductName: 'Winter Storm Severity Index',
    description: 'WPC CONUS winter storm severity index, a forecast impact product, not measured snow.',
  },
  'wpc-wso-snow': {
    officialProductName: 'Winter Storm Outlook (Snow)',
    description: 'WPC days 1–4 winter storm outlook for snow, probability guidance, not storm-total amounts.',
  },
  'wpc-wso-ice': {
    officialProductName: 'Winter Storm Outlook (Ice)',
    description: 'WPC days 1–4 winter storm outlook for ice, probability guidance, not measured ice.',
  },
  'wpc-qpf-day1': {
    officialProductName: 'WPC QPF Day 1',
    description: 'Weather Prediction Center day-1 quantitative precipitation forecast, liquid water, not snowfall.',
  },
  'wpc-qpf-day2': {
    officialProductName: 'WPC QPF Day 2',
    description: 'Weather Prediction Center day-2 quantitative precipitation forecast, liquid water, not snowfall.',
  },
  'wpc-qpf-day3': {
    officialProductName: 'WPC QPF Day 3',
    description: 'Weather Prediction Center day-3 quantitative precipitation forecast, liquid water, not snowfall.',
  },
  'cpc-610-temp': {
    officialProductName: '6–10 Day Temperature Outlook',
    description: 'CPC probability outlook for warmer or colder than normal in 6–10 days, not a deterministic forecast map.',
  },
  'cpc-610-prcp': {
    officialProductName: '6–10 Day Precipitation Outlook',
    description: 'CPC probability outlook for wetter or drier than normal in 6–10 days, not storm-total QPF.',
  },
  'cpc-814-temp': {
    officialProductName: '8–14 Day Temperature Outlook',
    description: 'CPC probability outlook for warmer or colder than normal in 8–14 days, not a short-range forecast.',
  },
  'cpc-814-prcp': {
    officialProductName: '8–14 Day Precipitation Outlook',
    description: 'CPC probability outlook for wetter or drier than normal in 8–14 days, not storm-total QPF.',
  },
  'usdm-current': {
    officialProductName: 'U.S. Drought Monitor',
    description: 'Weekly drought classification map, not precipitation forecast or live radar.',
  },
  'swpc-aurora': {
    officialProductName: 'Aurora Forecast',
    description: 'Space Weather Prediction Center aurora viewing probability, not weather radar or satellite cloud imagery.',
  },
  'nohrsc-sfav2': {
    officialProductName: 'Snowfall Analysis Version 2',
    description: 'NOHRSC CONUS snowfall analysis for the selected time window, a modeled blend, not gauge-only totals.',
  },
};

export function honestyForProductId(id: string): CatalogHonesty {
  const key = id.startsWith('nohrsc-sfav2-') ? 'nohrsc-sfav2' : id;
  const row = CATALOG_HONESTY[key];
  if (!row?.officialProductName?.trim() || !row.description?.trim()) {
    throw new Error(`Missing catalog honesty for ${id}`);
  }
  return row;
}

export function attachHonesty<T extends { id: string }>(
  partial: T,
): T & CatalogHonesty {
  return { ...partial, ...honestyForProductId(partial.id) };
}