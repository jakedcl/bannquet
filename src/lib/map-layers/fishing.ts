import {
  type GeoJSONSource,
  type Map as MlMap,
  type MapLayerMouseEvent,
  Popup as MlPopup,
} from 'maplibre-gl'
import type { FishingMapPlace, FreshwaterKind } from '@/lib/fishing/map-places'
import { WATER_PIN_COLOR } from '@/lib/fishing/water-places'
import { syncDepthBasemapLayers } from '@/lib/map-depth'

const KINDS: { id: FreshwaterKind; radius: number }[] = [
  { id: 'Lake', radius: 7 },
  { id: 'River', radius: 5 },
  { id: 'Stocking', radius: 4 },
]

export const FISHING_PLACE_LAYER_IDS = new Set(
  KINDS.map((layer) => `bannquet-fishing-${layer.id.toLowerCase()}`),
)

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
}

const hooks = new WeakMap<MlMap, HookState>()

function sourceId(kind: FreshwaterKind): string {
  return `bannquet-fishing-src-${kind.toLowerCase()}`
}

function layerId(kind: FreshwaterKind): string {
  return `bannquet-fishing-${kind.toLowerCase()}`
}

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
          href: place.href ?? '',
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

  detachHooks(map)
  const popup = new MlPopup({ closeButton: true, maxWidth: '18rem', className: 'bnqt-popup', offset: 8 })
  const river = (event: MapLayerMouseEvent) => {
    const site = event.features?.[0]?.properties?.site
    if (typeof site === 'string' && site) {
      if (options.onRiverSite) options.onRiverSite(site)
      else window.location.assign(`/fishing/${site}`)
    }
  }
  const place = (event: MapLayerMouseEvent) => {
    const properties = event.features?.[0]?.properties
    if (!properties) return
    popup.remove()
    popup.setLngLat(event.lngLat).setDOMContent(placePopup(properties as Record<string, string>)).addTo(map)
  }
  map.on('click', layerId('River'), river)
  for (const kind of ['Lake', 'Stocking'] as const) {
    map.on('click', layerId(kind), place)
    map.on('mouseenter', layerId(kind), () => { map.getCanvas().style.cursor = 'pointer' })
    map.on('mouseleave', layerId(kind), () => { map.getCanvas().style.cursor = '' })
  }
  map.on('mouseenter', layerId('River'), () => { map.getCanvas().style.cursor = 'pointer' })
  map.on('mouseleave', layerId('River'), () => { map.getCanvas().style.cursor = '' })
  hooks.set(map, { popup, river, place })
}

export function syncFishingMapLayer(
  map: MlMap,
  active: boolean,
  options: { origin: string; places: FishingMapPlace[]; onRiverSite?: (site: string) => void },
): void {
  if (!active) {
    removeFishingMapLayer(map)
    return
  }
  addFishingMapLayer(map, options)
}