import type { CameraStationRow, RiverStationRow, TideStationRow } from '@/lib/mountain-weather/water-stations';
import { weatherPopupModel } from '@/lib/maps/objects/weather-popup';
import type { MapPopupModel } from '@/lib/maps/popup-model';
import type { StationsView } from '@/lib/mountain-weather/water-stations';

export type StationsDirectoryPin = {
  rowId: string;
  name: string;
  href: string;
  lat: number;
  lng: number;
  subtitle: string;
  state: string | null;
  color: string;
};

const PIN_COLORS: Record<string, string> = {
  weather: '#5c4033',
  rivers: '#1d6fa5',
  tides: '#1d6fa5',
  cameras: '#2d6a4f',
};

export function riverStationPins(rows: RiverStationRow[]): StationsDirectoryPin[] {
  return rows
    .filter((row): row is RiverStationRow & { lat: number; lon: number } => row.lat != null && row.lon != null)
    .map((row) => ({
      rowId: row.stationId,
      name: row.name,
      href: row.href,
      lat: row.lat,
      lng: row.lon,
      subtitle: 'River gauge',
      state: row.state,
      color: PIN_COLORS.rivers,
    }));
}

export function tideStationPins(rows: TideStationRow[]): StationsDirectoryPin[] {
  return rows.map((row) => ({
    rowId: row.stationId,
    name: row.name,
    href: row.href,
    lat: row.lat,
    lng: row.lon,
    subtitle: 'Tide station',
    state: row.state,
    color: PIN_COLORS.tides,
  }));
}

export function cameraStationPins(rows: CameraStationRow[]): StationsDirectoryPin[] {
  return rows
    .filter((row): row is CameraStationRow & { lat: number; lng: number } => row.lat != null && row.lng != null)
    .map((row) => ({
      rowId: row.id,
      name: row.name,
      href: row.href,
      lat: row.lat,
      lng: row.lng,
      subtitle: row.manual ? 'Snow stake' : 'Webcam',
      state: row.state,
      color: PIN_COLORS.cameras,
    }));
}

export function stationsDirectoryGeoJson(pins: StationsDirectoryPin[]) {
  return {
    type: 'FeatureCollection' as const,
    features: pins.map((pin) => ({
      type: 'Feature' as const,
      geometry: { type: 'Point' as const, coordinates: [pin.lng, pin.lat] },
      properties: {
        rowId: pin.rowId,
        color: pin.color,
      },
    })),
  };
}

export function stationsDirectoryPopupModel(pin: StationsDirectoryPin, view: StationsView): MapPopupModel {
  if (view === 'cameras') {
    return weatherPopupModel({
      type: 'weather-webcam',
      name: pin.name,
      href: pin.href,
      detail: pin.subtitle,
      source: null,
      objectId: pin.rowId,
      lat: pin.lat,
      lng: pin.lng,
    });
  }
  if (view === 'rivers') {
    return weatherPopupModel({
      type: 'weather-station',
      name: pin.name,
      href: pin.href,
      detail: 'River gauge',
      source: 'USGS',
      lat: pin.lat,
      lng: pin.lng,
    });
  }
  if (view === 'tides') {
    return weatherPopupModel({
      type: 'weather-station',
      name: pin.name,
      href: pin.href,
      detail: 'Tide station',
      source: 'NOAA',
      lat: pin.lat,
      lng: pin.lng,
    });
  }
  return weatherPopupModel({
    type: 'weather-station',
    name: pin.name,
    href: pin.href,
    detail: pin.subtitle,
    source: 'NWS',
    lat: pin.lat,
    lng: pin.lng,
  });
}

export function stationsMapPinColor(view: StationsView): string {
  return PIN_COLORS[view === 'all' ? 'weather' : view] ?? PIN_COLORS.weather;
}