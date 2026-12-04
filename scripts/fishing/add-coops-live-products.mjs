// Adds `live` to every station in coops-ne-tide-catalog.json: which live instruments NOAA lists for it.
// Source: NOAA CO-OPS metadata lists (mdapi stations.json?type=waterlevels|met|watertemp). Free, no key.
// Run by hand: node scripts/fishing/add-coops-live-products.mjs
import { readFileSync, writeFileSync } from 'node:fs'

const FILE = new URL('../../src/lib/fishing/fixtures/coops-ne-tide-catalog.json', import.meta.url)
const BASE = 'https://api.tidesandcurrents.noaa.gov/mdapi/prod/webapi/stations.json?type='
const LISTS = { water_level: 'waterlevels', meteorological: 'met', water_temperature: 'watertemp' }

const catalog = JSON.parse(readFileSync(FILE, 'utf8'))
const sets = {}
for (const [product, type] of Object.entries(LISTS)) {
  const response = await fetch(BASE + type)
  if (!response.ok) throw new Error(`${type}: HTTP ${response.status}`)
  const body = await response.json()
  sets[product] = new Set(body.stations.map((station) => String(station.id)))
}

for (const station of catalog.stations) {
  station.live = Object.keys(LISTS).filter((product) => sets[product].has(station.id))
  if (station.waterTemp !== station.live.includes('water_temperature')) {
    throw new Error(`waterTemp flag disagrees with NOAA list for ${station.id}`)
  }
}
catalog.liveProductsFetchedAt = new Date().toISOString().slice(0, 10)
writeFileSync(FILE, JSON.stringify(catalog))
const count = (product) => catalog.stations.filter((station) => station.live.includes(product)).length
console.log(`stations ${catalog.stations.length}, water level ${count('water_level')}, met ${count('meteorological')}, water temp ${count('water_temperature')}`)
