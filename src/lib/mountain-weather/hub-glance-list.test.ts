import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  HUB_GLANCE_PRECIP_WIND_WINDOW_LABEL,
  hubGlanceHighLowUses48hWindow,
  weatherGlanceListWindowBanner,
} from '@/lib/mountain-weather/hub-glance';

describe('weatherGlanceListWindowBanner', () => {
  it('returns a shared banner when every row uses the standard 48-hour window', () => {
    const items = [
      { windowLabel: HUB_GLANCE_PRECIP_WIND_WINDOW_LABEL },
      { windowLabel: 'next 48 hours' },
    ];
    const banner = weatherGlanceListWindowBanner(items);
    assert.ok(banner);
    assert.match(banner!, /Next 48 hours:/);
    assert.match(banner!, /peak sustained wind/);
    assert.doesNotMatch(banner!, /High and low/);
  });

  it('returns null when any row uses a different window', () => {
    const banner = weatherGlanceListWindowBanner([
      { windowLabel: HUB_GLANCE_PRECIP_WIND_WINDOW_LABEL },
      { windowLabel: 'Next 7 days' },
    ]);
    assert.equal(banner, null);
  });

  it('does not claim high and low share the 48-hour window today', () => {
    assert.equal(hubGlanceHighLowUses48hWindow(), false);
  });
});