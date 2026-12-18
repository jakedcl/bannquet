import type { SpotMap } from '@/lib/maps/map-spot';

/**
 * What every map popup shows, whichever map it is on. A map builds one of these from its own data and hands it to
 * `MapPopupCard`; the card decides the look, so the four maps stay the same.
 */
export type PopupReadingTag = 'Measured' | 'Forecast' | 'Predicted' | 'Reported' | 'Official';

export type PopupLinkKind = 'page' | 'mountain' | 'station' | 'peak' | 'map' | 'crew' | 'source';

export type PopupLink = {
  kind: PopupLinkKind;
  label: string;
  href: string;
  /** Small second line, such as "1.2 mi away". */
  note?: string;
  external?: boolean;
};

export type PopupReading = {
  /** The one number that matters, already formatted: "34°", "5.2 ft", "Stocked May 3". */
  value: string;
  /** What it is: "Temperature", "River stage". */
  label?: string;
  tag: PopupReadingTag;
  /** How old it is, as text: "12 min ago". Null when the source gives none. */
  age?: string | null;
};

export type MapPopupModel = {
  title: string;
  /** What kind of thing it is: "Summit station", "River gauge", "Trailhead". */
  kindLabel: string;
  /** Where it is or who runs it, one short line. */
  subtitle?: string;
  reading?: PopupReading;
  /** A few more lines; each is one fact. */
  details?: string[];
  photoUrl?: string | null;
  /** The source credit. Always shown when given. */
  source?: { name: string; href?: string };
  links: PopupLink[];
  /** Set when the popup could not load everything, so it says so instead of looking empty. */
  note?: string;
  /** Pin location for the small NWS grid forecast chip on map popups. */
  at?: { lat: number; lng: number };
  /** The card body already shows the same NWS grid glance (skip the chip). */
  hideGridForecastChip?: boolean;
  /** Weather map webcams: load the shared live embed in the map detail sidebar. */
  webcamId?: string;
};

export type RelatedLinkOptions = {
  lat: number;
  lng: number;
  /** The thing's own page, shown first. */
  self?: { label: string; href: string };
  /** Maps this point also lives on, besides the one being viewed. */
  alsoOn?: SpotMap[];
  /** Hrefs already shown, so a link is never listed twice. */
  exclude?: string[];
  /** How far to look for the nearest mountain forecast and list peak, in meters. Defaults to a few km (pins). */
  radiusM?: number;
};
