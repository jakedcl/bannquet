import { challengePeakHref } from '@/lib/mountains/challenge-peak-href';
import { derivedNearestWeatherPlaceFromFiles } from '@/lib/maps/related-links';
import type { MapPopupModel, PopupLink } from '@/lib/maps/popup-model';
import type { MountainStateCode } from '@/lib/mountain-weather/slugs';

const STATE_LABEL: Record<MountainStateCode, string> = {
  ny: 'New York',
  vt: 'Vermont',
  nh: 'New Hampshire',
  me: 'Maine',
};

export type ChallengePeakPopupInput = {
  properties: Record<string, string | undefined>;
  lng: number;
  lat: number;
};

export function challengePeakPopupModel({ properties, lng, lat }: ChallengePeakPopupInput): MapPopupModel {
  const name = (properties.name ?? 'Peak').trim();
  const slug = properties.slug ?? '';
  const elevationFt = properties.elevationFt ? Number(properties.elevationFt) : null;
  const listShort = (properties.listShort ?? '').trim();
  const listName = (properties.listName ?? '').trim();
  const stateCode = properties.state as MountainStateCode | undefined;
  const stateLabel = stateCode && STATE_LABEL[stateCode] ? STATE_LABEL[stateCode] : null;

  const details = [
    elevationFt != null && Number.isFinite(elevationFt) ? `${elevationFt.toLocaleString('en-US')} ft` : null,
    stateLabel,
    listShort || listName || null,
  ].filter((line): line is string => Boolean(line));

  const placeId = (properties.placeId ?? '').trim();
  const links: PopupLink[] = [];
  const mountainHref = slug ? challengePeakHref(slug) : '';
  if (mountainHref) {
    links.push({ kind: 'page', label: placeId ? 'Mountain place' : 'Mountain page', href: mountainHref });
  }
  let forecastHref = (properties.forecastHref ?? '').trim();
  if (!forecastHref) {
    const near = derivedNearestWeatherPlaceFromFiles(lat, lng);
    forecastHref = near?.href ?? '';
  }
  if (forecastHref && forecastHref !== mountainHref) {
    links.push({ kind: 'mountain', label: 'Mountain forecast', href: forecastHref });
  }

  return {
    title: name,
    kindLabel: 'Challenge peak',
    details,
    links,
    at: { lat, lng },
  };
}