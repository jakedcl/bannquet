/** The NWS web page that shows an office's latest text bulletin (AFD, PNS, REC...) as text people can read. */
export function nwsProductPage(office: string, product: string): string {
  return `https://forecast.weather.gov/product.php?site=${office}&issuedby=${office}&product=${product}`;
}

const API_PRODUCT = /^https:\/\/api\.weather\.gov\/products\/types\/([A-Z0-9]{3})\/locations\/([A-Z]{3})(?:\/latest)?$/;

/** Readers fetch bulletins from the NWS API, which answers in raw JSON. Links for people go to the web page instead. */
export function readableSourceHref(href: string): string {
  const match = href.match(API_PRODUCT);
  return match ? nwsProductPage(match[2], match[1]) : href;
}

/** Addresses that open raw data or a file download instead of a page. */
export function isRawDataHref(href: string): boolean {
  return /^https:\/\/api\./.test(href) || /\.xml($|\?)/i.test(href) || /format=csv/i.test(href);
}
