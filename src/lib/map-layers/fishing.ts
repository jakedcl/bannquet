import {
  type GeoJSONSource,
  type Map as MlMap,
  type MapLayerMouseEvent,
  Popup as MlPopup,
} from 'maplibre-gl'
import type { FishingMapPlace, FreshwaterKind } from '@/lib/fishing/map-places'
import type { ParkingArea } from '@/lib/fishing/pfr'
import { WATER_PIN_COLOR } from '@/lib/fishing/water-places'
import { syncDepthBasemapLayers } from '@/lib/map-depth'
import {
  FISHING_PARKING_LAYER,
  FISHING_PARKING_SOURCE,
  FISHING_PLACE_LAYER_IDS,
  FISHING_LEGEND_ENTRIES,
  KINDS,
  layerId,
  sourceId,
  type FishingLegendEntry,
} from './fishing-meta'

export { FishingLegend } from './FishingLegend'
export {
  FISHING_PARKING_LAYER,
  FISHING_PARKING_SOURCE,
  FISHING_PLACE_LAYER_IDS,
  FISHING_LEGEND_ENTRIES,
  type FishingLegendEntry,
} from './fishing-meta'

type PointCollection = {
  type: 'FeatureCollection'
  features: Array<{
    type: 'Feature'
    geometry: { type: 'Point'; coordinates: [number, number] }
    properties: Record<string, string>
  }>
}

type HookState = {
  popup: MlPopup
  river: (event: MapLayerMouseEvent) => void
  place: (event: MapLayerMouseEvent) => void
  parking: (event: MapLayerMouseEvent) => void
}

const hooks = new WeakMap<MlMap, HookState>()

function collection(features: PointCollection['features']): PointCollection {
  return { type: 'FeatureCollection', features }
}

function placePoints(places: FishingMapPlace[], kind: FreshwaterKind): PointCollection {
  return collection(
    places.flatMap((place) => {
      if (place.kind !== kind) return []
      return [{
        type: 'Feature' as const,
        geometry: { type: 'Point' as const, coordinates: [place.lon, place.lat] },
        properties: {
          id: place.id,
          kind: place.kind,
          name: place.name,
          status: place.status ?? '',
          href:
            place.kind === 'River' && place.site
              ? `/fishing/${place.site}`
              : (place.href ?? ''),
          external: place.external ? 'true' : 'false',
          site: place.site ?? '',
        },
      }]
    }),
  )
}

function line(parent: HTMLElement, text: string, className: string) {
  const node = document.createElement('p')
  node.className = className
  node.textContent = text
  parent.append(node)
}

function parkingPoints(areas: ParkingArea[]): PointCollection {
  return collection(
    areas.flatMap((area) => {
      if (area.lat == null || area.lon == null) return []
      return [{
        type: 'Feature' as const,
        geometry: { type: 'Point' as const, coordinates: [area.lon, area.lat] },
        properties: {
          water: area.water,
          town: area.town ?? '',
          county: area.county ?? '',
          road: area.road ?? '',
          parkingNumber: area.parkingNumber ?? '',
          stocked: area.stocked ?? '',
          troutPresent: area.troutPresent ?? '',
          mapHref: area.mapHref ?? '',
          rulesHref: area.rulesHref ?? '',
        },
      }]
    }),
  )
}

function parkingPopup(properties: Record<string, string>): HTMLElement {
  const root = document.createElement('div')
  root.className = 'space-y-1 text-sm'
  line(root, properties.water || 'Parking', 'pr-6 font-bold')
  const place = [properties.town, properties.county].filter(Boolean).join(', ')
  if (place) line(root, place, 'text-ink-2')
  if (properties.road) line(root, properties.road, 'text-ink-2')
  if (properties.parkingNumber) line(root, `Parking ${properties.parkingNumber}`, 'text-ink-2')
  if (properties.stocked) line(root, `Stocked: ${properties.stocked}`, '')
  if (properties.troutPresent) line(root, `Trout present: ${properties.troutPresent}`, '')
  for (const [href, label] of [
    [properties.mapHref, 'PDF map'],
    [properties.rulesHref, 'Special regulations'],
  ] as const) {
    if (!href) continue
    const link = document.createElement('a')
    link.href = href
    link.target = '_blank'
    link.rel = 'noopener noreferrer'
    link.className = 'block font-bold underline'
    link.textContent = label
    root.append(link)
  }
  return root
}

function placePopup(properties: Record<string, string>): HTMLElement {
  const root = document.createElement('div')
  root.className = 'space-y-1 text-sm'
  line(root, properties.name || 'Water', 'pr-6 font-bold')
  if (properties.kind) line(root, properties.kind, 'text-ink-2')
  if (properties.status) line(root, properties.status, '')
  if (properties.href) {
    const link = document.createElement('a')
    link.href = properties.href
    if (properties.external === 'true') {
      link.target = '_blank'
      link.rel = 'noopener noreferrer'
    }
    link.className = 'block font-bold underline'
    link.textContent = properties.external === 'true' ? 'Site' : 'Page'
    root.append(link)
  }
  return root
}

function overlayBeforeId(map: MlMap): string | undefined {
  return (
    map.getLayer('explore-pin-hit')?.id ??
    map.getLayer('explore-route-casing')?.id ??
    map.getStyle().layers?.find((layer) => layer.id.startsWith('explore-'))?.id
  )
}

function detachHooks(map: MlMap): void {
  const state = hooks.get(map)
  if (!state) return
  map.off('click', layerId('River'), state.river)
  for (const kind of ['Lake', 'Stocking'] as const) {
    map.off('click', layerId(kind), state.place)
  }
  map.off('click', FISHING_PARKING_LAYER, state.parking)
  state.popup.remove()
  hooks.delete(map)
}

function removePlaceLayers(map: MlMap): void {
  detachHooks(map)
  for (const kind of KINDS) {
    const id = layerId(kind.id)
    if (map.getLayer(id)) map.removeLayer(id)
    const src = sourceId(kind.id)
    if (map.getSource(src)) map.removeSource(src)
  }
  if (map.getLayer(FISHING_PARKING_LAYER)) map.removeLayer(FISHING_PARKING_LAYER)
  if (map.getSource(FISHING_PARKING_SOURCE)) map.removeSource(FISHING_PARKING_SOURCE)
}

/** Remove bathymetry and freshwater place dots from a MapLibre map. */
export function removeFishingMapLayer(map: MlMap): void {
  syncDepthBasemapLayers(map, false, '')
  removePlaceLayers(map)
}

/** Topo bathymetry plus River / Lake / Stocking dots (under member routes and pins). */
export function addFishingMapLayer(
  map: MlMap,
  options: {
    origin: string
    places: FishingMapPlace[]
    parking?: ParkingArea[]
    onRiverSite?: (site: string) => void
  },
): void {
  const before = overlayBeforeId(map)
  syncDepthBasemapLayers(map, true, options.origin)

  for (const layer of KINDS) {
    const src = sourceId(layer.id)
    const id = layerId(layer.id)
    const data = placePoints(options.places, layer.id)
    if (!map.getSource(src)) {
      map.addSource(src, { type: 'geojson', data })
    } else {
      (map.getSource(src) as GeoJSONSource).setData(data)
    }
    if (!map.getLayer(id)) {
      map.addLayer(
        {
          id,
          type: 'circle',
          source: src,
          paint: {
            'circle-radius': layer.radius,
            'circle-color': WATER_PIN_COLOR[layer.id],
            'circle-stroke-width': 1,
            'circle-stroke-color': '#1a1a1a',
          },
        },
        before,
      )
    } else {
      map.moveLayer(id, before)
    }
  }

  const parkingAreas = options.parking ?? []
  const parkingData = parkingPoints(parkingAreas)
  if (!map.getSource(FISHING_PARKING_SOURCE)) {
    map.addSource(FISHING_PARKING_SOURCE, { type: 'geojson', data: parkingData })
  } else {
    (map.getSource(FISHING_PARKING_SOURCE) as GeoJSONSource).setData(parkingData)
  }
  if (!map.getLayer(FISHING_PARKING_LAYER)) {
    map.addLayer(
      {
        id: FISHING_PARKING_LAYER,
        type: 'circle',
        source: FISHING_PARKING_SOURCE,
        paint: {
          'circle-radius': 4,
          'circle-color': WATER_PIN_COLOR.parking,
          'circle-stroke-width': 1,
          'circle-stroke-color': '#1a1a1a',
        },
      },
      before,
    )
  } else {
    map.moveLayer(FISHING_PARKING_LAYER, before)
  }

  detachHooks(map)
  const popup = new MlPopup({ closeButton: true, maxWidth: '18rem', className: 'bnqt-popup', offset: 8 })
  const river = (event: MapLayerMouseEvent) => {
    const properties = event.features?.[0]?.properties
    if (!properties) return
    const site = properties.site
    if (typeof site === 'string' && site && options.onRiverSite) {
      options.onRiverSite(site)
      return
    }
    popup.remove()
    popup.setLngLat(event.lngLat).setDOMContent(placePopup(properties as Record<string, string>)).addTo(map)
  }
  const place = (event: MapLayerMouseEvent) => {
    const properties = event.features?.[0]?.properties
    if (!properties) return
    popup.remove()
    popup.setLngLat(event.lngLat).setDOMContent(placePopup(properties as Record<string, string>)).addTo(map)
  }
  const onParking = (event: MapLayerMouseEvent) => {
    const properties = event.features?.[0]?.properties
    if (!properties) return
    popup.remove()
    popup.setLngLat(event.lngLat).setDOMContent(parkingPopup(properties as Record<string, string>)).addTo(map)
  }
  map.on('click', layerId('River'), river)
  for (const kind of ['Lake', 'Stocking'] as const) {
    map.on('click', layerId(kind), place)
    map.on('mouseenter', layerId(kind), () => { map.getCanvas().style.cursor = 'pointer' })
    map.on('mouseleave', layerId(kind), () => { map.getCanvas().style.cursor = '' })
  }
  map.on('mouseenter', layerId('River'), () => { map.getCanvas().style.cursor = 'pointer' })
  map.on('mouseleave', layerId('River'), () => { map.getCanvas().style.cursor = '' })
  map.on('click', FISHING_PARKING_LAYER, onParking)
  map.on('mouseenter', FISHING_PARKING_LAYER, () => { map.getCanvas().style.cursor = 'pointer' })
  map.on('mouseleave', FISHING_PARKING_LAYER, () => { map.getCanvas().style.cursor = '' })
  hooks.set(map, { popup, river, place, parking: onParking })
}

export function syncFishingMapLayer(
  map: MlMap,
  active: boolean,
  options: {
    origin: string
    places: FishingMapPlace[]
    parking?: ParkingArea[]
    onRiverSite?: (site: string) => void
  },
): void {
  if (!active) {
    removeFishingMapLayer(map)
    return
  }
  addFishingMapLayer(map, options)
}