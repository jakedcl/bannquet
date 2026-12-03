import { test } from 'node:test';
import assert from 'node:assert/strict';
import { groupNotReporting, notReportingReasonFor, notReportingReasonText } from './not-reporting';

test('loader reasons get plain wording', () => {
  assert.equal(notReportingReasonText('no report in the last day'), 'no report in the last 24 hours');
  assert.equal(notReportingReasonText('no report in the last two hours'), 'no report in the last 2 hours');
  assert.equal(notReportingReasonText('no temperature or wind'), 'sends no temperature or wind');
  assert.equal(notReportingReasonText('no readable time stamp'), 'its report has no time');
  assert.equal(notReportingReasonText('NOHRSC table unavailable'), 'the snow depth table did not answer');
  assert.equal(
    notReportingReasonText('Could not load the latest NOHRSC Northeast snow depth table (HTTP 404)'),
    'the snow depth table did not answer',
  );
});

test('source errors read as the source not answering', () => {
  assert.equal(notReportingReasonText('HTTP 500'), 'source did not answer');
  assert.equal(notReportingReasonText('The operation was aborted due to timeout'), 'source did not answer');
  assert.equal(notReportingReasonText('fetch failed'), 'source did not answer');
  assert.equal(notReportingReasonText('Source data could not be parsed: Unexpected token'), 'the source sent something unreadable');
  assert.equal(
    notReportingReasonText('No latest observation published for this station (HTTP 404)'),
    'the source has published no report for it',
  );
});

test('unknown reasons pass through as given', () => {
  assert.equal(notReportingReasonText('Killington page changed'), 'Killington page changed');
});

test('groups by reason in first-seen order', () => {
  const groups = groupNotReporting([
    { name: 'A', stationId: 'A1', reason: 'sends no temperature or wind' },
    { name: 'B', reason: 'no report in the last 24 hours' },
    { name: 'C', stationId: 'C1', reason: 'sends no temperature or wind' },
  ]);
  assert.deepEqual(
    groups.map((g) => [g.reason, g.stations.map((s) => s.name)]),
    [
      ['sends no temperature or wind', ['A', 'C']],
      ['no report in the last 24 hours', ['B']],
    ],
  );
});

test('finds one station reason by id', () => {
  const entries = [{ name: 'Mount Washington', stationId: 'KMWN', reason: 'sends no temperature or wind' }];
  assert.equal(notReportingReasonFor(entries, 'KMWN'), 'sends no temperature or wind');
  assert.equal(notReportingReasonFor(entries, 'KBTV'), null);
  assert.equal(notReportingReasonFor(undefined, 'KMWN'), null);
});
