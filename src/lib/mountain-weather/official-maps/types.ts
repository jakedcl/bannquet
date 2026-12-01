import type {
  MapProductDef,
  PickerDef,
  QuestionSection,
} from '@/lib/mountain-weather/official-maps/product-defs';
import { QUESTION_SECTION_TITLES } from '@/lib/mountain-weather/official-maps/product-defs';

export type { MapProductDef, PickerDef, QuestionSection as MapQuestionSection, QuestionSection };

export const SECTION_TITLES = QUESTION_SECTION_TITLES;

export type OfficialMapKind =
  | 'official-forecast-graphic'
  | 'observed-analysis'
  | 'satellite-imagery'
  | 'modeled'
  | 'outlook';

export const OFFICIAL_MAP_KIND_LABELS: Record<OfficialMapKind, string> = {
  'official-forecast-graphic': 'Official forecast graphic',
  'observed-analysis': 'Observed analysis',
  'satellite-imagery': 'Satellite imagery',
  modeled: 'Modeled',
  outlook: 'Outlook',
};

export const OLD_GRAPHIC_DAYS = 90;

export type ResolvedMapVariant = {
  imageUrl: string;
  pageUrl: string;
  operator: string;
  officialProductName: string;
  description: string;
  kindLabel: string;
  lastModified: string | null;
  lastModifiedEt: string | null;
  stale: boolean;
  veryOld: boolean;
  httpOk: boolean;
  /** NDFD Northeast period picker: human window for the selected rank. */
  periodLabel?: string | null;
  /** Extra fine print for the selected forecast period. */
  periodTimingNote?: string | null;
  /** All period dropdown options (same reference time). */
  periodOptionLabels?: Record<string, string>;
};

export type OfficialMapCard = {
  product: MapProductDef;
  picker?: PickerDef;
  /** Keys the picker can select (office codes, period numbers, horizons). */
  pickerOptions: string[];
  selectedVariant: string;
  resolved: ResolvedMapVariant;
  /** Period dropdown labels (NDFD Northeast). */
  periodOptionLabels?: Record<string, string>;
};

export type OfficialMapsBundle = {
  mainBySection: Record<QuestionSection, OfficialMapCard[]>;
  moreBySection: Record<QuestionSection, OfficialMapCard[]>;
  failedProductIds: string[];
  resolvedAt: string;
};