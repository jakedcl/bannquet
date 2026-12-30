import assert from 'node:assert/strict';
import test from 'node:test';
import { riverGaugeSummary } from '@/lib/mcp/tools/river-gauge';

test('a gauge summary includes the Calculated flow verdict', () => {
  const text = riverGaugeSummary({
    name: 'Ausable River near Au Sable Forks',
    flowCfs: 908,
    flowNote: null,
    updatedAgo: '20m ago',
    verdict: 'Normal, near the median, steady (Calculated)',
    bannquetUrl: 'https://www.bannquet.com/fishing/04275500',
  });
  assert.match(text, /908 cfs/);
  assert.match(text, /20m ago/);
  assert.match(text, /Flow verdict: Normal, near the median, steady \(Calculated\)/);
});

test('a gauge summary says when there is no flow verdict', () => {
  const text = riverGaugeSummary({
    name: 'Ausable River near Au Sable Forks',
    flowCfs: 908,
    flowNote: null,
    updatedAgo: '20m ago',
    verdict: null,
    bannquetUrl: 'https://www.bannquet.com/fishing/04275500',
  });
  assert.match(text, /No flow verdict/);
  assert.doesNotMatch(text, /Flow verdict:/);
});
