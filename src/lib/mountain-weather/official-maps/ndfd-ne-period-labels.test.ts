import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  formatEtWeekdayTime,
  isNdfdNePeriodProduct,
  ndfdNePeriodOptionLabels,
  ndfdNePeriodTimingNote,
} from '@/lib/mountain-weather/official-maps/ndfd-ne-period-labels';

/** Tue 12:30 PM ET — UTC hour 17:30, MDL “day period” hours array. */
const REF = '2026-12-01T17:30:00.000Z';

describe('ndfd-ne-period-labels', () => {
  it('knows NDFD NE period products', () => {
    assert.equal(isNdfdNePeriodProduct('ndfd-ne-snowamt'), true);
    assert.equal(isNdfdNePeriodProduct('nohrsc-sfav2-24h'), false);
  });

  it('labels six-hour snow periods as Eastern windows', () => {
    const labels = ndfdNePeriodOptionLabels('ndfd-ne-snowamt', REF);
    assert.equal(labels['1'], 'Tue 7 AM – Tue 1 PM');
    assert.equal(labels['2'], 'Tue 1 PM – Tue 7 PM');
    assert.equal(labels['3'], 'Tue 7 PM – Wed 1 AM');
    const note = ndfdNePeriodTimingNote('ndfd-ne-snowamt', 1, REF);
    assert.match(note ?? '', /6 hours of snow/);
  });

  it('labels three-hour wind as valid-at times', () => {
    const labels = ndfdNePeriodOptionLabels('ndfd-ne-windspd', REF);
    assert.equal(labels['1'], 'Tue 7 AM');
    assert.equal(labels['2'], 'Tue 10 AM');
    assert.equal(labels['3'], 'Tue 1 PM');
  });

  it('labels max and min temp by forecast day in Eastern', () => {
    const maxLabels = ndfdNePeriodOptionLabels('ndfd-ne-maxt', REF);
    assert.equal(maxLabels['1'], 'Tue, Dec 1 daytime high');
    assert.equal(maxLabels['2'], 'Wed, Dec 2 daytime high');
    const minLabels = ndfdNePeriodOptionLabels('ndfd-ne-mint', REF);
    assert.match(minLabels['1'] ?? '', /nighttime low/);
  });

  it('admits uncertainty when reference time is missing', () => {
    const labels = ndfdNePeriodOptionLabels('ndfd-ne-qpf', null);
    assert.deepEqual(labels, {});
    const note = ndfdNePeriodTimingNote('ndfd-ne-wx', 2, 'not-a-date');
    assert.match(note ?? '', /could not be determined/);
  });

  it('formatEtWeekdayTime uses Eastern weekday', () => {
    const d = new Date('2026-12-01T18:00:00.000Z');
    assert.equal(formatEtWeekdayTime(d), 'Tue 1 PM');
  });
});