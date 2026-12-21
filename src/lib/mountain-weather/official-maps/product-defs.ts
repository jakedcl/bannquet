import { attachHonesty } from '@/lib/mountain-weather/official-maps/catalog-honesty';
import type { ProductCoverage } from '@/lib/mountain-weather/official-maps/map-product-coverage';
import type { OfficialMapKind } from '@/lib/mountain-weather/official-maps/types';
import { ERH_WFO_CODES, nwsOfficeOrg, nwsWinterPageUrl, type ErhWfo } from '@/lib/mountain-weather/official-maps/wfo';

export type MapProductPlacement = 'main-dropdown' | 'more';

export type QuestionSection = 'falling' | 'coming' | 'ground' | 'sky' | 'long-range';

/** @deprecated alias */
export type MapQuestionSection = QuestionSection;

export type PickerDef =
  | { type: 'office'; offices: readonly ErhWfo[] }
  | { type: 'period'; periods: readonly [1, 2, 3] };

export type MapProductDef = {
  id: string;
  title: string;
  /** As named on the official product page. */
  officialProductName: string;
  /** One sentence: what this map is and what it is not. */
  description: string;
  placement: MapProductPlacement;
  questionSection: QuestionSection;
  coverage: ProductCoverage;
  wholeUs?: boolean;
  /** Main dropdown sort order (lower first). */
  mainOrder?: number;
  operator: string;
  kind: OfficialMapKind;
  pageUrl: string;
  picker?: PickerDef;
  scope: 'always' | 'maine';
  snowHub?: boolean;
  snowTab?: boolean;
  mapsHub?: boolean;
};

export const QUESTION_SECTION_TITLES: Record<QuestionSection, string> = {
  falling: "What's falling or fell",
  coming: "What's coming",
  ground: "What's on the ground",
  sky: 'Sky now',
  'long-range': 'Long range and other',
};

export const QUESTION_SECTION_ORDER: QuestionSection[] = [
  'falling',
  'coming',
  'ground',
  'sky',
  'long-range',
];

const OFFICE_PICKER: PickerDef = { type: 'office', offices: ERH_WFO_CODES };
const PERIOD_PICKER: PickerDef = { type: 'period', periods: [1, 2, 3] };

const WPC_WSO = 'https://www.wpc.ncep.noaa.gov/wwd/wso/';
const WPC_WSSI = 'https://www.wpc.ncep.noaa.gov/wwd/wssi/';
const WPC_QPF = 'https://www.wpc.ncep.noaa.gov/qpf/qpf2.shtml';
const NDFD_NE = 'https://graphical.weather.gov/sectors/northeast.php?element=SnowAmt';
const GOES_NE = 'https://www.star.nesdis.noaa.gov/GOES/GOES19_Sector.php?sector=ne';
const NERFC = 'https://www.weather.gov/nerfc/snow';
const CPC_610 = 'https://www.cpc.ncep.noaa.gov/products/predictions/610day/';
const CPC_814 = 'https://www.cpc.ncep.noaa.gov/products/predictions/814day/';
const USDM = 'https://droughtmonitor.unl.edu/';
const SWPC = 'https://www.swpc.noaa.gov/products/aurora-3-day-forecast';
const CAR_STORM = 'https://www.weather.gov/car/StormTotalMaps';
const CAR_FG = 'https://www.weather.gov/car/ForecastGraphics';

type ProductDraft = Omit<MapProductDef, 'placement' | 'scope' | 'officialProductName' | 'description'> & {
  scope?: MapProductDef['scope'];
};

function main(partial: ProductDraft): MapProductDef {
  return attachHonesty({ placement: 'main-dropdown', scope: 'always', ...partial });
}

function more(partial: ProductDraft): MapProductDef {
  return attachHonesty({ placement: 'more', scope: 'always', ...partial });
}

/** Main page: office- and period-picker dropdown cards. */
const MAIN_DROPDOWNS: MapProductDef[] = [
  main({
    id: 'nws-event-total-snow',
    title: 'Event total snow',
    questionSection: 'falling',
    coverage: 'place-wfo',
    mainOrder: 10,
    operator: 'National Weather Service',
    kind: 'official-forecast-graphic',
    pageUrl: nwsWinterPageUrl('BTV'),
    picker: OFFICE_PICKER,
    scope: 'always',
    snowHub: true,
    mapsHub: true,
  }),
  main({
    id: 'nws-event-total-ice',
    title: 'Event total ice',
    questionSection: 'coming',
    coverage: 'place-wfo',
    mainOrder: 20,
    operator: 'National Weather Service',
    kind: 'official-forecast-graphic',
    pageUrl: nwsWinterPageUrl('BTV'),
    picker: OFFICE_PICKER,
    scope: 'always',
    snowHub: true,
    snowTab: true,
  }),
  main({
    id: 'wpc-wssi-wfo',
    title: 'Winter storm impact',
    questionSection: 'coming',
    coverage: 'place-wfo',
    mainOrder: 25,
    operator: 'Weather Prediction Center',
    kind: 'official-forecast-graphic',
    pageUrl: WPC_WSSI,
    picker: OFFICE_PICKER,
    scope: 'always',
    snowHub: true,
    snowTab: true,
  }),
  main({
    id: 'wpc-wssi-ne',
    title: 'Winter storm impact · Northeast',
    questionSection: 'coming',
    coverage: 'nerfc',
    mainOrder: 26,
    operator: 'Weather Prediction Center',
    kind: 'official-forecast-graphic',
    pageUrl: WPC_WSSI,
    scope: 'always',
    snowHub: true,
    snowTab: true,
    mapsHub: true,
  }),
  main({
    id: 'erh-gis-snow',
    title: 'Snowfall forecast map',
    questionSection: 'falling',
    coverage: 'place-wfo',
    mainOrder: 30,
    operator: 'NWS Eastern Region',
    kind: 'official-forecast-graphic',
    pageUrl: 'https://www.weather.gov/erh/ghwo?wfo=btv',
    picker: OFFICE_PICKER,
    scope: 'always',
    snowHub: true,
    mapsHub: true,
  }),
  main({
    id: 'erh-gis-ice',
    title: 'Ice forecast map',
    questionSection: 'coming',
    coverage: 'place-wfo',
    mainOrder: 40,
    operator: 'NWS Eastern Region',
    kind: 'official-forecast-graphic',
    pageUrl: 'https://www.weather.gov/erh/ghwo?wfo=btv',
    picker: OFFICE_PICKER,
    scope: 'always',
    snowHub: true,
    mapsHub: true,
  }),
  main({
    id: 'ndfd-office-snowamt',
    title: 'Forecast snow amount (by office)',
    questionSection: 'coming',
    coverage: 'place-wfo',
    mainOrder: 50,
    operator: 'National Digital Forecast Database (NWS)',
    kind: 'official-forecast-graphic',
    pageUrl: NDFD_NE,
    picker: OFFICE_PICKER,
    scope: 'always',
    snowHub: true,
  }),
  main({
    id: 'erh-gis-qpf',
    title: 'Rain and melted snow forecast map',
    questionSection: 'coming',
    coverage: 'place-wfo',
    mainOrder: 60,
    operator: 'NWS Eastern Region',
    kind: 'official-forecast-graphic',
    pageUrl: 'https://www.weather.gov/erh/ghwo?wfo=btv',
    picker: OFFICE_PICKER,
    scope: 'always',
    mapsHub: true,
  }),
  main({
    id: 'ndfd-ne-snowamt',
    title: 'Forecast snow amount · Northeast',
    questionSection: 'falling',
    coverage: 'ndfd-northeast',
    mainOrder: 70,
    operator: 'National Digital Forecast Database (NWS)',
    kind: 'official-forecast-graphic',
    pageUrl: NDFD_NE,
    picker: PERIOD_PICKER,
    scope: 'always',
    snowHub: true,
    mapsHub: true,
  }),
  main({
    id: 'ndfd-ne-windgust',
    title: 'Forecast wind gust · Northeast',
    questionSection: 'coming',
    coverage: 'ndfd-northeast',
    mainOrder: 80,
    operator: 'National Digital Forecast Database (NWS)',
    kind: 'official-forecast-graphic',
    pageUrl: NDFD_NE,
    picker: PERIOD_PICKER,
    scope: 'always',
    mapsHub: true,
  }),
  main({
    id: 'ndfd-ne-windspd',
    title: 'Forecast wind speed · Northeast',
    questionSection: 'coming',
    coverage: 'ndfd-northeast',
    mainOrder: 90,
    operator: 'National Digital Forecast Database (NWS)',
    kind: 'official-forecast-graphic',
    pageUrl: NDFD_NE,
    picker: PERIOD_PICKER,
    scope: 'always',
  }),
  main({
    id: 'ndfd-ne-qpf',
    title: 'Forecast rain and melted snow · Northeast',
    questionSection: 'coming',
    coverage: 'ndfd-northeast',
    mainOrder: 100,
    operator: 'National Digital Forecast Database (NWS)',
    kind: 'official-forecast-graphic',
    pageUrl: NDFD_NE,
    picker: PERIOD_PICKER,
    scope: 'always',
    mapsHub: true,
  }),
  main({
    id: 'ndfd-ne-mint',
    title: 'Forecast low temperature · Northeast',
    questionSection: 'coming',
    coverage: 'ndfd-northeast',
    mainOrder: 110,
    operator: 'National Digital Forecast Database (NWS)',
    kind: 'official-forecast-graphic',
    pageUrl: NDFD_NE,
    picker: PERIOD_PICKER,
    scope: 'always',
    mapsHub: true,
  }),
  main({
    id: 'ndfd-ne-maxt',
    title: 'Forecast high temperature · Northeast',
    questionSection: 'coming',
    coverage: 'ndfd-northeast',
    mainOrder: 120,
    operator: 'National Digital Forecast Database (NWS)',
    kind: 'official-forecast-graphic',
    pageUrl: NDFD_NE,
    picker: PERIOD_PICKER,
    scope: 'always',
    mapsHub: true,
  }),
  main({
    id: 'ndfd-ne-wx',
    title: 'Forecast weather type · Northeast',
    questionSection: 'coming',
    coverage: 'ndfd-northeast',
    mainOrder: 130,
    operator: 'National Digital Forecast Database (NWS)',
    kind: 'official-forecast-graphic',
    pageUrl: NDFD_NE,
    picker: PERIOD_PICKER,
    scope: 'always',
    mapsHub: true,
  }),
];

const MORE_PRODUCTS: MapProductDef[] = [
  more({
    id: 'nws-btv-winter-hazards',
    title: 'Winter hazards · Vermont',
    questionSection: 'coming',
    coverage: 'wfo-btv-vermont',
    operator: nwsOfficeOrg('BTV'),
    kind: 'official-forecast-graphic',
    pageUrl: nwsWinterPageUrl('BTV'),
    snowHub: true,
    mapsHub: true,
  }),
  more({
    id: 'nws-car-storm-northwoods',
    title: 'Event total snow · North Woods',
    questionSection: 'falling',
    coverage: 'maine-car',
    operator: nwsOfficeOrg('CAR'),
    kind: 'official-forecast-graphic',
    pageUrl: CAR_STORM,
    scope: 'maine',
    snowHub: true,
    mapsHub: true,
  }),
  more({
    id: 'nws-car-storm-greenville',
    title: 'Event total snow · Greenville area',
    questionSection: 'falling',
    coverage: 'maine-car',
    operator: nwsOfficeOrg('CAR'),
    kind: 'official-forecast-graphic',
    pageUrl: CAR_STORM,
    scope: 'maine',
    snowHub: true,
    mapsHub: true,
  }),
  more({
    id: 'nws-car-storm-bangor',
    title: 'Event total snow · Bangor area',
    questionSection: 'falling',
    coverage: 'maine-car',
    operator: nwsOfficeOrg('CAR'),
    kind: 'official-forecast-graphic',
    pageUrl: CAR_STORM,
    scope: 'maine',
    snowHub: true,
    mapsHub: true,
  }),
  more({
    id: 'nws-car-min-wind-chill',
    title: 'Minimum wind chill · Caribou area',
    questionSection: 'coming',
    coverage: 'maine-car',
    operator: nwsOfficeOrg('CAR'),
    kind: 'official-forecast-graphic',
    pageUrl: nwsWinterPageUrl('CAR'),
    scope: 'maine',
    snowHub: true,
    mapsHub: true,
  }),
  more({
    id: 'car-rec-baxter_sky1',
    title: 'Recreation forecast · Baxter · Sky',
    questionSection: 'coming',
    coverage: 'maine-car',
    operator: nwsOfficeOrg('CAR'),
    kind: 'official-forecast-graphic',
    pageUrl: CAR_FG,
    scope: 'maine',
  }),
  more({
    id: 'car-rec-acadia_sky1',
    title: 'Recreation forecast · Acadia · Sky',
    questionSection: 'coming',
    coverage: 'maine-car',
    operator: nwsOfficeOrg('CAR'),
    kind: 'official-forecast-graphic',
    pageUrl: CAR_FG,
    scope: 'maine',
  }),
  more({
    id: 'ndfd-ne-iceaccum',
    title: 'Forecast ice accumulation · Northeast',
    questionSection: 'coming',
    coverage: 'ndfd-northeast',
    mainOrder: 45,
    operator: 'National Digital Forecast Database (NWS)',
    kind: 'official-forecast-graphic',
    pageUrl: NDFD_NE,
    picker: PERIOD_PICKER,
    mapsHub: true,
  }),
  more({
    id: 'wpc-ne-surface',
    title: 'Surface analysis · Northeast',
    questionSection: 'sky',
    coverage: 'wpc-ne',
    operator: 'Weather Prediction Center',
    kind: 'official-forecast-graphic',
    pageUrl: 'https://www.wpc.ncep.noaa.gov/html/sfc2.shtml',
    mapsHub: true,
  }),
  more({
    id: 'opc-atlantic-surface',
    title: 'West Atlantic surface analysis',
    questionSection: 'sky',
    coverage: 'ndfd-northeast',
    operator: 'Ocean Prediction Center',
    kind: 'official-forecast-graphic',
    pageUrl: 'https://ocean.weather.gov/UA/',
    mapsHub: true,
  }),
  more({
    id: 'coastwatch-ne-sst',
    title: 'Northeast sea surface temperature',
    questionSection: 'ground',
    coverage: 'ndfd-northeast',
    operator: 'NOAA CoastWatch',
    kind: 'observed-analysis',
    pageUrl: 'https://coastwatch.noaa.gov/cw/html/cwHome.html',
    mapsHub: true,
  }),
  more({
    id: 'goes19-ne-goes-sandwich',
    title: 'Satellite · Northeast · clouds and heights',
    questionSection: 'sky',
    coverage: 'goes-ne',
    operator: 'NOAA STAR (GOES-19)',
    kind: 'satellite-imagery',
    pageUrl: GOES_NE,
    mapsHub: true,
  }),
  more({
    id: 'goes19-ne-goes-ir13',
    title: 'Satellite · Northeast · infrared',
    questionSection: 'sky',
    coverage: 'goes-ne',
    operator: 'NOAA STAR (GOES-19)',
    kind: 'satellite-imagery',
    pageUrl: GOES_NE,
    mapsHub: true,
  }),
  more({
    id: 'goes19-ne-goes-wv08',
    title: 'Satellite · Northeast · water vapor',
    questionSection: 'sky',
    coverage: 'goes-ne',
    operator: 'NOAA STAR (GOES-19)',
    kind: 'satellite-imagery',
    pageUrl: GOES_NE,
    mapsHub: true,
  }),
  more({
    id: 'nerfc-ice-thickness',
    title: 'River ice thickness (today)',
    questionSection: 'ground',
    coverage: 'nerfc',
    operator: 'Northeast River Forecast Center',
    kind: 'observed-analysis',
    pageUrl: NERFC,
    mapsHub: true,
  }),
  more({
    id: 'nerfc-nohrsc-sd',
    title: 'Snow depth (high contrast)',
    questionSection: 'ground',
    coverage: 'nerfc',
    operator: 'Northeast River Forecast Center',
    kind: 'modeled',
    pageUrl: NERFC,
    snowHub: true,
    snowTab: true,
  }),
  more({
    id: 'nerfc-nohrsc-swe',
    title: 'Water in the snow (high contrast)',
    questionSection: 'ground',
    coverage: 'nerfc',
    operator: 'Northeast River Forecast Center',
    kind: 'modeled',
    pageUrl: NERFC,
    snowHub: true,
    snowTab: true,
  }),
  more({
    id: 'nerfc-melt-total',
    title: 'Snowmelt total',
    questionSection: 'ground',
    coverage: 'nerfc',
    operator: 'Northeast River Forecast Center',
    kind: 'modeled',
    pageUrl: NERFC,
    snowHub: true,
    snowTab: true,
  }),
  more({
    id: 'car-rec-acadia_waveheight1',
    title: 'Recreation forecast · Acadia · wave height',
    questionSection: 'ground',
    coverage: 'maine-car',
    operator: nwsOfficeOrg('CAR'),
    kind: 'official-forecast-graphic',
    pageUrl: CAR_FG,
    scope: 'maine',
  }),
  more({
    id: 'wpc-wssi-conus',
    title: 'Winter storm impact · lower 48',
    questionSection: 'long-range',
    coverage: 'conus',
    wholeUs: true,
    operator: 'Weather Prediction Center',
    kind: 'official-forecast-graphic',
    pageUrl: WPC_WSSI,
    snowHub: true,
  }),
  more({
    id: 'wpc-wso-snow',
    title: 'Winter storm outlook · snow · days 1–4',
    questionSection: 'long-range',
    coverage: 'conus',
    wholeUs: true,
    operator: 'Weather Prediction Center',
    kind: 'official-forecast-graphic',
    pageUrl: WPC_WSO,
    snowHub: true,
    snowTab: true,
  }),
  more({
    id: 'wpc-wso-ice',
    title: 'Winter storm outlook · ice · days 1–4',
    questionSection: 'long-range',
    coverage: 'conus',
    wholeUs: true,
    operator: 'Weather Prediction Center',
    kind: 'official-forecast-graphic',
    pageUrl: WPC_WSO,
    snowHub: true,
    snowTab: true,
  }),
  more({
    id: 'wpc-qpf-day1',
    title: 'Expected rain and melted snow · day 1',
    questionSection: 'long-range',
    coverage: 'conus',
    wholeUs: true,
    operator: 'Weather Prediction Center',
    kind: 'official-forecast-graphic',
    pageUrl: WPC_QPF,
  }),
  more({
    id: 'wpc-qpf-day2',
    title: 'Expected rain and melted snow · day 2',
    questionSection: 'long-range',
    coverage: 'conus',
    wholeUs: true,
    operator: 'Weather Prediction Center',
    kind: 'official-forecast-graphic',
    pageUrl: WPC_QPF,
  }),
  more({
    id: 'wpc-qpf-day3',
    title: 'Expected rain and melted snow · day 3',
    questionSection: 'long-range',
    coverage: 'conus',
    wholeUs: true,
    operator: 'Weather Prediction Center',
    kind: 'official-forecast-graphic',
    pageUrl: WPC_QPF,
  }),
  more({
    id: 'cpc-610-temp',
    title: '6–10 day temperature outlook',
    questionSection: 'long-range',
    coverage: 'conus',
    wholeUs: true,
    operator: 'Climate Prediction Center',
    kind: 'outlook',
    pageUrl: CPC_610,
  }),
  more({
    id: 'cpc-610-prcp',
    title: '6–10 day precipitation outlook',
    questionSection: 'long-range',
    coverage: 'conus',
    wholeUs: true,
    operator: 'Climate Prediction Center',
    kind: 'outlook',
    pageUrl: CPC_610,
  }),
  more({
    id: 'cpc-814-temp',
    title: '8–14 day temperature outlook',
    questionSection: 'long-range',
    coverage: 'conus',
    wholeUs: true,
    operator: 'Climate Prediction Center',
    kind: 'outlook',
    pageUrl: CPC_814,
  }),
  more({
    id: 'cpc-814-prcp',
    title: '8–14 day precipitation outlook',
    questionSection: 'long-range',
    coverage: 'conus',
    wholeUs: true,
    operator: 'Climate Prediction Center',
    kind: 'outlook',
    pageUrl: CPC_814,
  }),
  more({
    id: 'usdm-current',
    title: 'Drought',
    questionSection: 'long-range',
    coverage: 'conus',
    wholeUs: true,
    operator: 'U.S. Drought Monitor (USDA/NOAA/UNL)',
    kind: 'observed-analysis',
    pageUrl: USDM,
  }),
  more({
    id: 'swpc-aurora',
    title: 'Aurora forecast · northern hemisphere',
    questionSection: 'long-range',
    coverage: 'conus',
    wholeUs: true,
    operator: 'Space Weather Prediction Center',
    kind: 'official-forecast-graphic',
    pageUrl: SWPC,
    mapsHub: true,
  }),
];

export const MAP_PRODUCTS: MapProductDef[] = [...MAIN_DROPDOWNS, ...MORE_PRODUCTS];

export function mapProductById(id: string): MapProductDef | undefined {
  return MAP_PRODUCTS.find((p) => p.id === id);
}