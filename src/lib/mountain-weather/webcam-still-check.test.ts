import assert from 'node:assert/strict';
import test from 'node:test';
import { judgeStillResponse } from '@/lib/mountain-weather/webcam-still-check';

const NOW = Date.parse('2026-12-23T21:30:00Z');
const base = { status: 200, url: 'https://example.com/cam.jpg', contentType: 'image/jpeg', lastModified: null };

test('judgeStillResponse catches dead cameras that still answer 200', () => {
  const judge = (over: Partial<Parameters<typeof judgeStillResponse>[0]>) =>
    judgeStillResponse({ ...base, ...over }, NOW).state;
  assert.equal(judge({}), 'up');
  assert.equal(judge({ lastModified: 'Wed, 23 Dec 2026 21:29:00 GMT' }), 'up');
  assert.equal(judge({ lastModified: 'Thu, 30 Apr 2026 02:05:12 GMT' }), 'down');
  assert.equal(judge({ url: 'https://player.brownrice.com/snapshot/x', contentType: 'image/png' }), 'down');
  assert.equal(judge({ url: 'https://example.com/x.png', contentType: 'image/png' }), 'up');
  assert.equal(judge({ url: 'https://static-cdn.jtvnw.net/ttv-static/404_preview-640x360.jpg' }), 'down');
});

test('judgeStillResponse keeps a camera when only our request failed', () => {
  assert.equal(judgeStillResponse({ ...base, status: 404 }, NOW).state, 'down');
  assert.equal(judgeStillResponse({ ...base, status: 403 }, NOW).state, 'unknown');
  assert.equal(judgeStillResponse({ ...base, status: 500 }, NOW).state, 'unknown');
});
