import assert from 'node:assert/strict';
import test from 'node:test';
import { packFitTrack, parseFit } from './fit';

const FIT_EPOCH_S = 631065600;
const toSemicircles = (deg: number) => Math.round((deg * 2 ** 31) / 180);

/** A tiny FIT file: one record definition, one full record, one compressed-timestamp record. */
function sampleFit(): Uint8Array {
  const body: number[] = [];
  const u8 = (value: number) => body.push(value & 0xff);
  const u16 = (value: number) => {
    u8(value);
    u8(value >> 8);
  };
  const u32 = (value: number) => {
    u16(value & 0xffff);
    u16(value >>> 16);
  };

  // Definition, local 0 -> record (20): timestamp, lat, lng, altitude.
  u8(0x40);
  u8(0);
  u8(0);
  u16(20);
  u8(4);
  for (const [num, size, base] of [[253, 4, 0x86], [0, 4, 0x85], [1, 4, 0x85], [2, 2, 0x84]]) {
    u8(num!);
    u8(size!);
    u8(base!);
  }
  const start = Date.UTC(2025, 6, 13, 8, 53, 53) / 1000 - FIT_EPOCH_S;
  // Full record at Trap Dike's start.
  u8(0x00);
  u32(start);
  u32(toSemicircles(44.1832));
  u32(toSemicircles(-73.9618));
  u16((676.6 + 500) * 5);
  // Compressed timestamp record, 3 s later. Its timestamp field is 0xFFFFFFFF (invalid).
  u8(0x80 | ((start + 3) & 0x1f));
  u32(0xffffffff);
  u32(toSemicircles(44.184));
  u32(toSemicircles(-73.961));
  u16(0xffff);

  const header = [14, 0x20, 0, 0, ...new Uint8Array(new Uint32Array([body.length]).buffer), 0x2e, 0x46, 0x49, 0x54, 0, 0];
  return new Uint8Array([...header, ...body, 0, 0]);
}

test('FIT records become track points with times and elevation', () => {
  const track = parseFit(sampleFit());
  assert.equal(track.points.length, 2);
  assert.ok(Math.abs(track.points[0]!.lat - 44.1832) < 1e-6);
  assert.ok(Math.abs(track.points[0]!.lng + 73.9618) < 1e-6);
  assert.ok(Math.abs(track.points[0]!.ele! - 676.6) < 0.2);
  assert.equal(track.points[1]!.ele, null);
  assert.equal(track.startedAt, '2025-07-13T08:53:53.000Z');
  assert.equal(track.endedAt, '2025-07-13T08:53:56.000Z');
});

test('a file that is not FIT gives no points', () => {
  const track = parseFit(new TextEncoder().encode('<gpx></gpx> not a fit file'));
  assert.deepEqual(track, { points: [], startedAt: null, endedAt: null });
});

test('a FIT file packs like a GPX route', () => {
  const packed = packFitTrack(sampleFit());
  assert.ok(packed);
  assert.equal(packed.name, null);
  assert.ok(packed.points.length >= 2);
  assert.ok(packed.distanceM > 0);
  assert.equal(packed.startedAt, parseFit(sampleFit()).startedAt);
});

test('a file with no FIT route packs to null', () => {
  assert.equal(packFitTrack(new TextEncoder().encode('nope')), null);
});
