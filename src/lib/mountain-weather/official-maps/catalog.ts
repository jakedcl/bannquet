import type { OfficialMapCatalogEntry, OfficialMapGroupId } from '@/lib/mountain-weather/official-maps/types';
import { ERH_WFO_CODES, nwsOfficeOrg, nwsWinterPageUrl } from '@/lib/mountain-weather/official-maps/wfo';

const WPC_WSO_PAGE = 'https://www.wpc.ncep.noaa.gov/wwd/wso/';
const WPC_WSSI_PAGE = 'https://www.wpc.ncep.noaa.gov/wwd/wssi/';
const WPC_QPF_PAGE = 'https://www.wpc.ncep.noaa.gov/qpf/qpf2.shtml';
const NDFD_NE_PAGE = 'https://graphical.weather.gov/sectors/northeast.php?element=SnowAmt';
const GOES_NE_PAGE = 'https://www.star.nesdis.noaa.gov/GOES/GOES19_Sector.php?sector=ne';
const NERFC_SNOW = 'https://www.weather.gov/nerfc/snow';
const USDM_PAGE = 'https://droughtmonitor.unl.edu/';
const SWPC_AURORA = 'https://www.swpc.noaa.gov/products/aurora-3-day-forecast';

function pushStormTotals(out: OfficialMapCatalogEntry[]) {
  for (const office of ERH_WFO_CODES) {
    const low = office.toLowerCase();
    const org = nwsOfficeOrg(office);
    const page = nwsWinterPageUrl(office);
    out.push({
      id: `nws-${low}-event-total-ice`,
      label: `Event total ice · WFO ${office}`,
      group: 'snow-winter',
      operator: org,
      kind: 'official-forecast-graphic',
      pageUrl: page,
      imageUrl: `https://www.weather.gov/images/${low}/winter/StormTotalIce.jpg`,
      offices: [office],
      snowHub: true,
      snowTab: true,
      mapsHub: true,
    });
    const snowUrls = [
      `https://www.weather.gov/images/${low}/winter/StormTotalSnow.jpg`,
      `https://www.weather.gov/images/${low}/winter/StormTotalSnow.png`,
    ];
    out.push({
      id: `nws-${low}-event-total-snow`,
      label: `Event total snow · WFO ${office}`,
      group: 'snow-winter',
      operator: org,
      kind: 'official-forecast-graphic',
      pageUrl: page,
      imageUrl: snowUrls[0],
      imageUrlCandidates: snowUrls,
      offices: [office],
      snowHub: true,
      snowTab: true,
      mapsHub: true,
    });
  }
  const carWinter = nwsWinterPageUrl('CAR');
  for (const [slug, label] of [
    ['StormTotalSnow_NorthWoods', 'Event total snow · North Woods'],
    ['StormTotalSnow_GreenvilleArea', 'Event total snow · Greenville area'],
    ['StormTotalSnow_BangorArea', 'Event total snow · Bangor area'],
  ] as const) {
    out.push({
      id: `nws-car-winter-${slug.toLowerCase()}`,
      label,
      group: 'snow-winter',
      operator: nwsOfficeOrg('CAR'),
      kind: 'official-forecast-graphic',
      pageUrl: 'https://www.weather.gov/car/StormTotalMaps',
      imageUrl: `https://www.weather.gov/images/car/winter/${slug}.png`,
      offices: ['CAR'],
      snowHub: true,
      mapsHub: true,
    });
  }
  out.push({
    id: 'nws-car-winter-min-wind-chill',
    label: 'Minimum wind chill · Caribou area',
    group: 'snow-winter',
    operator: nwsOfficeOrg('CAR'),
    kind: 'official-forecast-graphic',
    pageUrl: carWinter,
    imageUrl: 'https://www.weather.gov/images/car/winter/MinWindChill.png',
    offices: ['CAR'],
    snowHub: true,
    mapsHub: true,
  });
  out.push({
    id: 'nws-btv-winter-hazards',
    label: 'Winter hazards · Burlington area',
    group: 'snow-winter',
    operator: nwsOfficeOrg('BTV'),
    kind: 'official-forecast-graphic',
    pageUrl: nwsWinterPageUrl('BTV'),
    imageUrl: 'https://www.weather.gov/images/btv/winter/Hazards.jpg',
    offices: ['BTV'],
    snowHub: true,
    mapsHub: true,
  });
}

function pushErhGis(out: OfficialMapCatalogEntry[]) {
  for (const office of ERH_WFO_CODES) {
    const org = nwsOfficeOrg(office);
    const page = `https://www.weather.gov/erh/ghwo?wfo=${office.toLowerCase()}`;
    for (const [suffix, label, snow] of [
      ['Snow', 'GIS snowfall', true],
      ['QPF', 'GIS liquid precipitation', false],
      ['Ice', 'GIS ice', true],
    ] as const) {
      out.push({
        id: `erh-gis-${office.toLowerCase()}-${suffix.toLowerCase()}`,
        label: `${label} · WFO ${office}`,
        group: snow ? 'snow-winter' : 'forecast',
        operator: org,
        kind: 'official-forecast-graphic',
        pageUrl: page,
        imageUrl: `https://www.weather.gov/images/erh/gis/${office}_${suffix}.png`,
        offices: [office],
        snowHub: snow,
        snowTab: snow,
        mapsHub: true,
      });
    }
  }
}

function pushWpcWinter(out: OfficialMapCatalogEntry[]) {
  out.push(
    {
      id: 'wpc-wso-snow-days-1-4',
      label: 'Winter storm outlook · snow · days 1–4',
      group: 'snow-winter',
      operator: 'Weather Prediction Center',
      kind: 'official-forecast-graphic',
      pageUrl: WPC_WSO_PAGE,
      imageUrl: 'https://www.wpc.ncep.noaa.gov/wwd/wso/images/WSO_snow_day_1to4.png',
      snowHub: true,
      snowTab: true,
      mapsHub: true,
    },
    {
      id: 'wpc-wso-ice-days-1-4',
      label: 'Winter storm outlook · ice · days 1–4',
      group: 'snow-winter',
      operator: 'Weather Prediction Center',
      kind: 'official-forecast-graphic',
      pageUrl: WPC_WSO_PAGE,
      imageUrl: 'https://www.wpc.ncep.noaa.gov/wwd/wso/images/WSO_ice_day_1to4.png',
      snowHub: true,
      snowTab: true,
      mapsHub: true,
    },
    {
      id: 'wpc-wssi-overall-ne',
      label: 'Winter Storm Severity Index · Northeast overall',
      group: 'snow-winter',
      operator: 'Weather Prediction Center',
      kind: 'official-forecast-graphic',
      pageUrl: WPC_WSSI_PAGE,
      imageUrl: 'https://www.wpc.ncep.noaa.gov/wwd/wssi/images/WSSI_OVERALL_NE.png',
      snowHub: true,
      snowTab: true,
      mapsHub: true,
    },
    {
      id: 'wpc-wssi-overall-conus',
      label: 'Winter Storm Severity Index · CONUS overall',
      group: 'snow-winter',
      operator: 'Weather Prediction Center',
      kind: 'official-forecast-graphic',
      pageUrl: WPC_WSSI_PAGE,
      imageUrl: 'https://www.wpc.ncep.noaa.gov/wwd/wssi/images/WSSI_OVERALL_CONUS.png',
      snowHub: true,
      mapsHub: true,
    },
  );
}

function pushNdfd(out: OfficialMapCatalogEntry[]) {
  const elements: Array<[string, string, OfficialMapGroupId, boolean]> = [
    ['SnowAmt', 'Snow amount', 'snow-winter', true],
    ['WindGust', 'Wind gust', 'forecast', false],
    ['WindSpd', 'Wind speed', 'forecast', false],
    ['QPF', 'Liquid precipitation', 'forecast', false],
    ['MinT', 'Minimum temperature', 'forecast', false],
    ['MaxT', 'Maximum temperature', 'forecast', false],
    ['Wx', 'Weather type', 'forecast', false],
  ];
  for (const [el, name, group, snow] of elements) {
    for (const period of [1, 2, 3]) {
      out.push({
        id: `ndfd-ne-${el.toLowerCase()}-p${period}`,
        label: `NDFD ${name} · Northeast · period ${period}`,
        group,
        operator: 'National Digital Forecast Database (NWS)',
        kind: 'official-forecast-graphic',
        pageUrl: NDFD_NE_PAGE,
        imageUrl: `https://graphical.weather.gov/images/conus/${el}${period}_ne.png`,
        snowHub: snow,
        snowTab: snow && period === 1,
        mapsHub: true,
      });
    }
  }
  for (const office of ERH_WFO_CODES) {
    const low = office.toLowerCase();
    out.push({
      id: `ndfd-${low}-snowamt-p1`,
      label: `NDFD snow amount · WFO ${office} · period 1`,
      group: 'snow-winter',
      operator: nwsOfficeOrg(office),
      kind: 'official-forecast-graphic',
      pageUrl: `https://graphical.weather.gov/sectors/btv.php?element=SnowAmt`,
      imageUrl: `https://graphical.weather.gov/images/conus/SnowAmt1_${low}.png`,
      offices: [office],
      snowHub: true,
      mapsHub: true,
    });
  }
}

function pushGoes(out: OfficialMapCatalogEntry[]) {
  const base = 'https://cdn.star.nesdis.noaa.gov/GOES19/ABI/SECTOR/ne';
  const rows: Array<[id: string, label: string, path: string]> = [
    ['goes19-ne-sandwich-600', 'GOES-19 · Northeast · sandwich', `${base}/Sandwich/600x600.jpg`],
    ['goes19-ne-sandwich-latest', 'GOES-19 · Northeast · sandwich (latest)', `${base}/Sandwich/latest.jpg`],
    ['goes19-ne-band13', 'GOES-19 · Northeast · clean IR (band 13)', `${base}/13/latest.jpg`],
    ['goes19-ne-airmass', 'GOES-19 · Northeast · air mass', `${base}/AirMass/latest.jpg`],
    ['goes19-ne-fire-temp', 'GOES-19 · Northeast · fire temperature', `${base}/FireTemperature/latest.jpg`],
  ];
  for (const [id, label, url] of rows) {
    out.push({
      id,
      label,
      group: 'satellite-radar',
      operator: 'NOAA STAR (GOES-19)',
      kind: 'satellite-imagery',
      pageUrl: GOES_NE_PAGE,
      imageUrl: url,
      mapsHub: true,
    });
  }
}

function pushCarRec(out: OfficialMapCatalogEntry[]) {
  const page = 'https://www.weather.gov/car/ForecastGraphics';
  const baxter = [
    'Baxter_Wind1',
    'Baxter_Sky1',
    'Baxter_PoP1',
    'Baxter_MaxT1',
    'Baxter_MaxT2',
  ];
  for (const file of baxter) {
    const snow = file.includes('WindChill') || file.includes('Sky');
    out.push({
      id: `nws-car-recsrf-${file.toLowerCase()}`,
      label: `Recreation forecast · Baxter · ${file.replace('Baxter_', '')}`,
      group: snow ? 'snow-winter' : 'forecast',
      operator: nwsOfficeOrg('CAR'),
      kind: 'official-forecast-graphic',
      pageUrl: page,
      imageUrl: `https://www.weather.gov/images/car/recsrf/${file}.png`,
      offices: ['CAR'],
      mapsHub: true,
    });
  }
  for (const file of ['Acadia_Wind1', 'Acadia_Sky1', 'Acadia_PoP1', 'Acadia_MaxT1', 'Acadia_WaveHeight1']) {
    out.push({
      id: `nws-car-recsrf-${file.toLowerCase()}`,
      label: `Recreation forecast · Acadia · ${file.replace('Acadia_', '')}`,
      group: file === 'Acadia_WaveHeight1' ? 'rivers-ice' : 'forecast',
      operator: nwsOfficeOrg('CAR'),
      kind: 'official-forecast-graphic',
      pageUrl: page,
      imageUrl: `https://www.weather.gov/images/car/recsrf/${file}.png`,
      offices: ['CAR'],
      mapsHub: true,
    });
  }
}

function pushWpcQpf(out: OfficialMapCatalogEntry[]) {
  const rows = [
    ['wpc-qpf-day1', 'Day 1', 'fill_94qwbg.gif'],
    ['wpc-qpf-day2', 'Day 2', 'fill_98qwbg.gif'],
    ['wpc-qpf-day3', 'Day 3', 'fill_99qwbg.gif'],
  ] as const;
  for (const [id, day, file] of rows) {
    out.push({
      id,
      label: `Quantitative precipitation · ${day}`,
      group: 'forecast',
      operator: 'Weather Prediction Center',
      kind: 'official-forecast-graphic',
      pageUrl: WPC_QPF_PAGE,
      imageUrl: `https://www.wpc.ncep.noaa.gov/qpf/${file}`,
      mapsHub: true,
    });
  }
}

function pushCpc(out: OfficialMapCatalogEntry[]) {
  const base = 'https://www.cpc.ncep.noaa.gov/products/predictions';
  const rows = [
    ['cpc-610-temp', '6–10 day temperature outlook', `${base}/610day/610temp.new.gif`, '610day'],
    ['cpc-610-prcp', '6–10 day precipitation outlook', `${base}/610day/610prcp.new.gif`, '610day'],
    ['cpc-814-temp', '8–14 day temperature outlook', `${base}/814day/814temp.new.gif`, '814day'],
    ['cpc-814-prcp', '8–14 day precipitation outlook', `${base}/814day/814prcp.new.gif`, '814day'],
  ] as const;
  for (const [id, label, url, bucket] of rows) {
    out.push({
      id,
      label,
      group: 'outlooks',
      operator: 'Climate Prediction Center',
      kind: 'outlook',
      pageUrl: `${base}/${bucket}/`,
      imageUrl: url,
      snowHub: false,
      mapsHub: true,
    });
  }
}

function pushNerfc(out: OfficialMapCatalogEntry[]) {
  const rows = [
    ['nerfc-ice-thickness', 'River ice thickness (today)', 'ice_thickness_today.png', 'rivers-ice', 'observed-analysis'],
    ['nerfc-nohrsc-sd-hc', 'NOHRSC snow depth (high contrast)', 'NOHRSC_SD_highcontrast.png', 'snow-winter', 'modeled'],
    ['nerfc-nohrsc-swe-hc', 'NOHRSC snow water equivalent (high contrast)', 'NOHRSC_SWE_highcontrast.png', 'snow-winter', 'modeled'],
    ['nerfc-melt-total', 'Snowmelt total', 'melt_total.png', 'snow-winter', 'modeled'],
  ] as const;
  for (const [id, label, file, group, kind] of rows) {
    out.push({
      id,
      label,
      group,
      operator: 'Northeast River Forecast Center',
      kind,
      pageUrl: NERFC_SNOW,
      imageUrl: `https://www.weather.gov/images/nerfc/ops/${file}`,
      snowHub: group === 'snow-winter',
      snowTab: group === 'snow-winter',
      mapsHub: true,
    });
  }
}

function pushMisc(out: OfficialMapCatalogEntry[]) {
  out.push(
    {
      id: 'swpc-aurora-north-latest',
      label: 'Aurora forecast · northern hemisphere',
      group: 'space-weather',
      operator: 'Space Weather Prediction Center',
      kind: 'official-forecast-graphic',
      pageUrl: SWPC_AURORA,
      imageUrl: 'https://services.swpc.noaa.gov/images/animations/ovation/north/latest.jpg',
      mapsHub: true,
    },
    {
      id: 'usdm-current-ne',
      label: 'U.S. Drought Monitor · current map',
      group: 'outlooks',
      operator: 'U.S. Drought Monitor (USDA/NOAA/UNL)',
      kind: 'observed-analysis',
      pageUrl: USDM_PAGE,
      imageUrl: 'https://droughtmonitor.unl.edu/data/png/current/current_usdm.png',
      mapsHub: true,
    },
  );
}

/** Dynamic-resolver placeholders filled in read-official-maps. */
export function nohrscSfav2CatalogIds(): string[] {
  return ['nohrsc-sfav2-6h', 'nohrsc-sfav2-24h', 'nohrsc-sfav2-48h', 'nohrsc-sfav2-72h'];
}

let cached: OfficialMapCatalogEntry[] | null = null;

export function officialMapCatalog(): OfficialMapCatalogEntry[] {
  if (cached) return cached;
  const out: OfficialMapCatalogEntry[] = [];
  pushStormTotals(out);
  pushErhGis(out);
  pushWpcWinter(out);
  pushNdfd(out);
  pushGoes(out);
  pushCarRec(out);
  pushWpcQpf(out);
  pushCpc(out);
  pushNerfc(out);
  pushMisc(out);
  cached = out;
  return out;
}

export function officialMapCatalogForCheck(): Array<{ id: string; imageUrl: string; imageUrlCandidates?: string[] }> {
  return officialMapCatalog().map((e) => ({
    id: e.id,
    imageUrl: e.imageUrl,
    imageUrlCandidates: e.imageUrlCandidates,
  }));
}