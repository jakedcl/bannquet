import { MAP_PRODUCTS, type MapProductDef } from '@/lib/mountain-weather/official-maps/product-defs';
import { nwsOfficeOrg, nwsWinterPageUrl, type ErhWfo } from '@/lib/mountain-weather/official-maps/wfo';

export type VariantSpec = {
  imageUrl: string;
  imageUrlCandidates?: string[];
  pageUrl: string;
  operator: string;
  label: string;
};

const SINGLE_URLS: Record<string, string> = {
  'nws-car-storm-northwoods': 'https://www.weather.gov/images/car/winter/StormTotalSnow_NorthWoods.png',
  'nws-car-storm-greenville': 'https://www.weather.gov/images/car/winter/StormTotalSnow_GreenvilleArea.png',
  'nws-car-storm-bangor': 'https://www.weather.gov/images/car/winter/StormTotalSnow_BangorArea.png',
  'nws-car-min-wind-chill': 'https://www.weather.gov/images/car/winter/MinWindChill.png',
  'nws-btv-winter-hazards': 'https://www.weather.gov/images/btv/winter/Hazards.jpg',
  'wpc-wssi-ne': 'https://www.wpc.ncep.noaa.gov/wwd/wssi/images/WSSI_OVERALL_NE.png',
  'wpc-wssi-conus': 'https://www.wpc.ncep.noaa.gov/wwd/wssi/images/WSSI_OVERALL_CONUS.png',
  'wpc-wso-snow': 'https://www.wpc.ncep.noaa.gov/wwd/wso/images/WSO_snow_day_1to4.png',
  'wpc-wso-ice': 'https://www.wpc.ncep.noaa.gov/wwd/wso/images/WSO_ice_day_1to4.png',
  'wpc-qpf-day1': 'https://www.wpc.ncep.noaa.gov/qpf/fill_94qwbg.gif',
  'wpc-qpf-day2': 'https://www.wpc.ncep.noaa.gov/qpf/fill_98qwbg.gif',
  'wpc-qpf-day3': 'https://www.wpc.ncep.noaa.gov/qpf/fill_99qwbg.gif',
  'cpc-610-temp': 'https://www.cpc.ncep.noaa.gov/products/predictions/610day/610temp.new.gif',
  'cpc-610-prcp': 'https://www.cpc.ncep.noaa.gov/products/predictions/610day/610prcp.new.gif',
  'cpc-814-temp': 'https://www.cpc.ncep.noaa.gov/products/predictions/814day/814temp.new.gif',
  'cpc-814-prcp': 'https://www.cpc.ncep.noaa.gov/products/predictions/814day/814prcp.new.gif',
  'usdm-current': 'https://droughtmonitor.unl.edu/data/png/current/current_usdm.png',
  'swpc-aurora': 'https://services.swpc.noaa.gov/images/animations/ovation/north/latest.jpg',
  'nerfc-ice-thickness': 'https://www.weather.gov/images/nerfc/ops/ice_thickness_today.png',
  'nerfc-nohrsc-sd': 'https://www.weather.gov/images/nerfc/ops/NOHRSC_SD_highcontrast.png',
  'nerfc-nohrsc-swe': 'https://www.weather.gov/images/nerfc/ops/NOHRSC_SWE_highcontrast.png',
  'nerfc-melt-total': 'https://www.weather.gov/images/nerfc/ops/melt_total.png',
  'goes19-ne-goes-sandwich': 'https://cdn.star.nesdis.noaa.gov/GOES19/ABI/SECTOR/ne/Sandwich/latest.jpg',
  'goes19-ne-goes-ir13': 'https://cdn.star.nesdis.noaa.gov/GOES19/ABI/SECTOR/ne/13/latest.jpg',
  'goes19-ne-goes-wv08': 'https://cdn.star.nesdis.noaa.gov/GOES19/ABI/SECTOR/ne/08/latest.jpg',
  'wpc-ne-surface': 'https://www.wpc.ncep.noaa.gov/sfc/namnesfcwbg.gif',
  'opc-atlantic-surface': 'https://ocean.weather.gov/shtml/A_west_00hrsfc.gif',
  'coastwatch-ne-sst': 'https://coastwatch.noaa.gov/erddap/griddap/noaacwBLENDEDsstDaily.png',
  'car-rec-baxter_wind1': 'https://www.weather.gov/images/car/recsrf/Baxter_Wind1.png',
  'car-rec-baxter_sky1': 'https://www.weather.gov/images/car/recsrf/Baxter_Sky1.png',
  'car-rec-baxter_pop1': 'https://www.weather.gov/images/car/recsrf/Baxter_PoP1.png',
  'car-rec-acadia_wind1': 'https://www.weather.gov/images/car/recsrf/Acadia_Wind1.png',
  'car-rec-acadia_sky1': 'https://www.weather.gov/images/car/recsrf/Acadia_Sky1.png',
  'car-rec-acadia_waveheight1': 'https://www.weather.gov/images/car/recsrf/Acadia_WaveHeight1.png',
};

/** Dynamic SFAv2 horizons filled at runtime. */
let sfav2HorizonUrls: Record<string, string> = {};

export function setSfav2HorizonUrls(urls: Record<string, string>): void {
  sfav2HorizonUrls = urls;
}

const NDFD_EL: Record<string, string> = {
  'ndfd-ne-snowamt': 'SnowAmt',
  'ndfd-ne-windgust': 'WindGust',
  'ndfd-ne-windspd': 'WindSpd',
  'ndfd-ne-qpf': 'QPF',
  'ndfd-ne-mint': 'MinT',
  'ndfd-ne-maxt': 'MaxT',
  'ndfd-ne-wx': 'Wx',
  'ndfd-ne-iceaccum': 'IceAccum',
};

function officeVariant(product: MapProductDef, office: ErhWfo): VariantSpec {
  const low = office.toLowerCase();
  switch (product.id) {
    case 'nws-event-total-snow':
      return {
        imageUrl: `https://www.weather.gov/images/${low}/winter/StormTotalSnow.jpg`,
        imageUrlCandidates: [
          `https://www.weather.gov/images/${low}/winter/StormTotalSnow.jpg`,
          `https://www.weather.gov/images/${low}/winter/StormTotalSnow.png`,
        ],
        pageUrl: nwsWinterPageUrl(office),
        operator: nwsOfficeOrg(office),
        label: `${product.title} · WFO ${office}`,
      };
    case 'nws-event-total-ice':
      return {
        imageUrl: `https://www.weather.gov/images/${low}/winter/StormTotalIce.jpg`,
        pageUrl: nwsWinterPageUrl(office),
        operator: nwsOfficeOrg(office),
        label: `${product.title} · WFO ${office}`,
      };
    case 'erh-gis-snow':
      return {
        imageUrl: `https://www.weather.gov/images/erh/gis/${office}_Snow.png`,
        pageUrl: `https://www.weather.gov/erh/ghwo?wfo=${low}`,
        operator: nwsOfficeOrg(office),
        label: `${product.title} · WFO ${office}`,
      };
    case 'erh-gis-qpf':
      return {
        imageUrl: `https://www.weather.gov/images/erh/gis/${office}_QPF.png`,
        pageUrl: `https://www.weather.gov/erh/ghwo?wfo=${low}`,
        operator: nwsOfficeOrg(office),
        label: `${product.title} · WFO ${office}`,
      };
    case 'erh-gis-ice':
      return {
        imageUrl: `https://www.weather.gov/images/erh/gis/${office}_Ice.png`,
        pageUrl: `https://www.weather.gov/erh/ghwo?wfo=${low}`,
        operator: nwsOfficeOrg(office),
        label: `${product.title} · WFO ${office}`,
      };
    case 'ndfd-office-snowamt':
      return {
        imageUrl: `https://graphical.weather.gov/images/northeast/SnowAmt1_ne.png`,
        pageUrl: `https://graphical.weather.gov/sectors/northeast.php?element=SnowAmt`,
        operator: nwsOfficeOrg(office),
        label: `${product.title} · WFO ${office}`,
      };
    case 'wpc-wssi-wfo':
      return {
        imageUrl: `https://www.wpc.ncep.noaa.gov/wwd/wssi/images/WSSI_OVERALL_${office}.png`,
        pageUrl: `https://www.wpc.ncep.noaa.gov/wwd/wssi/wssi.php?id=${low}`,
        operator: 'Weather Prediction Center',
        label: `${product.title} · WFO ${office}`,
      };
    default:
      throw new Error(`unknown office product ${product.id}`);
  }
}

export function variantSpecForProduct(product: MapProductDef, variantKey: string): VariantSpec | null {
  if (product.picker?.type === 'office') {
    const office = variantKey.toUpperCase() as ErhWfo;
    if (!product.picker.offices.includes(office)) return null;
    return officeVariant(product, office);
  }
  if (product.picker?.type === 'period') {
    const period = Number(variantKey);
    if (![1, 2, 3].includes(period)) return null;
    const el = NDFD_EL[product.id];
    if (!el) return null;
    return {
      imageUrl: `https://graphical.weather.gov/images/northeast/${el}${period}_ne.png`,
      pageUrl: product.pageUrl,
      operator: product.operator,
      label: `${product.title} · period ${period}`,
    };
  }
  if (product.id.startsWith('nohrsc-sfav2-')) {
    const horizon = product.id.replace('nohrsc-sfav2-', '');
    const url = sfav2HorizonUrls[horizon];
    if (!url) return null;
    return {
      imageUrl: url,
      pageUrl: product.pageUrl,
      operator: product.operator,
      label: product.title,
    };
  }
  const url = SINGLE_URLS[product.id];
  if (!url) return null;
  return {
    imageUrl: url,
    pageUrl: product.pageUrl,
    operator: product.operator,
    label: product.title,
  };
}

export function defaultVariantKey(product: MapProductDef, defaultOffice: ErhWfo): string {
  if (product.picker?.type === 'office') {
    return product.picker.offices.includes(defaultOffice) ? defaultOffice : 'BTV';
  }
  if (product.picker?.type === 'period') return '1';
  return 'default';
}

/** Flat catalog for URL checker — one representative URL per product variant edge. */
export function allUrlsForUrlCheck(): Array<{ id: string; imageUrl: string; imageUrlCandidates?: string[] }> {
  const out: Array<{ id: string; imageUrl: string; imageUrlCandidates?: string[] }> = [];
  for (const product of MAP_PRODUCTS) {
    if (product.picker?.type === 'office') {
      for (const office of product.picker.offices) {
        const spec = officeVariant(product, office);
        out.push({
          id: `${product.id}:${office}`,
          imageUrl: spec.imageUrl,
          imageUrlCandidates: spec.imageUrlCandidates,
        });
      }
    } else if (product.picker?.type === 'period') {
      for (const p of product.picker.periods) {
        const spec = variantSpecForProduct(product, String(p));
        if (spec) out.push({ id: `${product.id}:p${p}`, imageUrl: spec.imageUrl });
      }
    } else {
      const spec = variantSpecForProduct(product, 'default');
      if (spec) out.push({ id: product.id, imageUrl: spec.imageUrl });
    }
  }
  return out;
}

/** SFAv2 CONUS images discovered at runtime — append during URL check. */
export function sfav2RowsForCheck(horizonUrls: Record<string, string>): Array<{ id: string; imageUrl: string }> {
  return Object.entries(horizonUrls).map(([horizon, imageUrl]) => ({
    id: `nohrsc-sfav2-${horizon}`,
    imageUrl,
  }));
}