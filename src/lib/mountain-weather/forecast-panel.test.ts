import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  forecastIssuedPhrase,
  forecastPanelSubtitle,
  formatForecastIssuedEt,
} from '@/lib/mountain-weather/forecast-panel';

describe('formatForecastIssuedEt', () => {
  it('returns null for missing or invalid times', () => {
    assert.equal(formatForecastIssuedEt(null), null);
    assert.equal(formatForecastIssuedEt(''), null);
    assert.equal(formatForecastIssuedEt('not-a-date'), null);
  });

  it('formats a valid ISO time in Eastern Time', () => {
    const label = formatForecastIssuedEt('2025-06-15T14:30:00-04:00');
    assert.equal(label, 'Jun 15, 2:30 PM');
  });
});

describe('forecastIssuedPhrase', () => {
  it('admits when the source gave no issuance time', () => {
    assert.equal(forecastIssuedPhrase(null), 'Issue time not provided');
    assert.equal(forecastIssuedPhrase(undefined), 'Issue time not provided');
  });

  it('labels updated vs issued', () => {
    const at = '2026-12-01T18:40:00-05:00';
    assert.match(forecastIssuedPhrase(at, 'issued'), /^Issued /);
    assert.match(forecastIssuedPhrase(at, 'updated'), /^Updated /);
    assert.match(forecastIssuedPhrase(at, 'issued'), / ET$/);
  });
});

describe('forecastPanelSubtitle', () => {
  it('uses a custom issuedLine when the source is link-only', () => {
    const line = forecastPanelSubtitle({
      product: 'Graphical Hazardous Weather Outlook (GHWO)',
      org: 'National Weather Service Gray (GYX)',
      description: 'Hazard outlook maps on the NWS site',
      issuedLine: 'Link only · issue time not shown here',
    });
    assert.match(line, /Link only · issue time not shown here$/);
    assert.doesNotMatch(line, /Issue time not provided/);
  });

  it('joins product, office, description, detail, and issuance', () => {
    const line = forecastPanelSubtitle({
      product: 'Gridpoint Forecast',
      org: 'National Weather Service Burlington',
      description: 'Model and forecaster grid for this map point',
      detail: 'Summits above 4,000 ft',
      issuedAt: '2026-12-01T18:40:00-05:00',
      verb: 'updated',
    });
    assert.match(line, /Gridpoint Forecast/);
    assert.match(line, /NWS Burlington/);
    assert.match(line, /Model and forecaster grid/);
    assert.match(line, /Summits above 4,000 ft/);
    assert.match(line, /Updated .+ ET$/);
  });
});