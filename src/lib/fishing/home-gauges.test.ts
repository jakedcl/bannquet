import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { groupedFlow, pickHomeGauges } from '@/lib/fishing/home-gauges'
import type { GaugeView } from '@/lib/fishing/readings'

function gauge(site: string, region: GaugeView['region'], flow: string | null, extra: Partial<GaugeView> = {}): GaugeView {
  return {
    site,
    name: 'ESOPUS CREEK AT COLDBROOK NY',
    region,
    county: null,
    state: null,
    lat: null,
    lon: null,
    flow,
    flowNote: null,
    trend: null,
    height: null,
    heightNote: null,
    temp: null,
    tempNote: null,
    flowState: flow ? 'value' : 'no-reading',
    heightState: 'not-measured',
    tempState: 'not-measured',
    updatedAt: '2026-12-03T15:00:00Z',
    tempAt: null,
    status: null,
    usgsHref: `https://waterdata.usgs.gov/monitoring-location/USGS-${site}/`,
    ...extra,
  }
}

describe('pickHomeGauges', () => {
  it('takes the first gauge with a flow in each mountain region, in region order', () => {
    const rows = pickHomeGauges([
      gauge('1', 'Catskills', null),
      gauge('2', 'Catskills', '312', { flowAt: '2026-12-03T14:45:00Z', tempState: 'value', temp: '41.0 °F (5.0 °C)' }),
      gauge('3', 'Catskills', '90'),
      gauge('4', 'Whites', '1230'),
      gauge('5', 'New Jersey', '50'),
    ])
    assert.deepEqual(rows.map((row) => row.site), ['2', '4'])
    assert.equal(rows[0].name, 'Esopus Creek at Coldbrook')
    assert.equal(rows[0].at, '2026-12-03T14:45:00Z')
    assert.equal(rows[0].temp, '41.0 °F (5.0 °C)')
    assert.equal(rows[1].at, '2026-12-03T15:00:00Z')
  })

  it('drops a trailing ", VT" from the USGS name without leaving the comma', () => {
    const [row] = pickHomeGauges([gauge('6', 'Greens', '134', { name: 'MAD RIVER NEAR MORETOWN, VT' })])
    assert.equal(row.name, 'Mad River near Moretown')
  })

  it('stops at the limit', () => {
    const rows = pickHomeGauges(
      [gauge('1', 'Catskills', '1'), gauge('2', 'Adirondacks', '2'), gauge('3', 'Greens', '3')],
      2,
    )
    assert.equal(rows.length, 2)
  })
})

describe('groupedFlow', () => {
  it('adds thousands commas and leaves other text alone', () => {
    assert.equal(groupedFlow('1230'), '1,230')
    assert.equal(groupedFlow('12.5'), '12.5')
    assert.equal(groupedFlow('312 ft³/s'), '312 ft³/s')
  })
})
