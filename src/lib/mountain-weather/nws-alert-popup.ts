import type { MapPopupModel } from '@/lib/maps/popup-model';

export function nwsAlertPopupModel(props: {
  event?: string;
  validLabel?: string;
  headline?: string;
}): MapPopupModel {
  const details = [props.headline, props.validLabel].filter(Boolean) as string[];
  return {
    title: props.event?.trim() || 'Alert',
    kindLabel: 'NWS alert',
    details: details.length ? details : undefined,
    links: [],
    hideGridForecastChip: true,
  };
}