import { simplifyForStorage, trackStats, type PackedTrack, type TrackPoint } from '@/lib/gpx';

/** FIT timestamps count seconds from 1989-12-31T00:00:00Z. */
const FIT_EPOCH_S = 631065600;
const RECORD_MESSAGE = 20;
const FIELD_LAT = 0;
const FIELD_LNG = 1;
const FIELD_ALTITUDE = 2;
const FIELD_ENHANCED_ALTITUDE = 78;
const FIELD_TIMESTAMP = 253;
const SEMICIRCLE_TO_DEG = 180 / 2 ** 31;

type FieldDef = { num: number; size: number };
type Definition = { global: number; littleEndian: boolean; fields: FieldDef[]; devSize: number };

export type FitTrack = { points: TrackPoint[]; startedAt: string | null; endedAt: string | null };

function readInt(view: DataView, at: number, size: number, littleEndian: boolean, signed: boolean): number | null {
  if (size === 1) {
    const value = signed ? view.getInt8(at) : view.getUint8(at);
    return value === (signed ? 0x7f : 0xff) ? null : value;
  }
  if (size === 2) {
    const value = signed ? view.getInt16(at, littleEndian) : view.getUint16(at, littleEndian);
    return value === (signed ? 0x7fff : 0xffff) ? null : value;
  }
  if (size === 4) {
    const value = signed ? view.getInt32(at, littleEndian) : view.getUint32(at, littleEndian);
    return value === (signed ? 0x7fffffff : 0xffffffff) ? null : value;
  }
  return null;
}

/**
 * Read the GPS points out of a Garmin FIT activity file (record messages only).
 * Handles compressed timestamp headers, developer fields and chained files.
 */
export function parseFit(bytes: Uint8Array): FitTrack {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const points: TrackPoint[] = [];
  let firstTs: number | null = null;
  let lastPointTs: number | null = null;
  let offset = 0;

  while (offset + 12 <= bytes.length) {
    const headerSize = view.getUint8(offset);
    const dataSize = view.getUint32(offset + 4, true);
    const signature = String.fromCharCode(...bytes.subarray(offset + 8, offset + 12));
    if (signature !== '.FIT' || headerSize < 12) break;
    let at = offset + headerSize;
    const end = Math.min(bytes.length, at + dataSize);
    const definitions = new Map<number, Definition>();
    let lastTs = 0;

    while (at < end) {
      const header = view.getUint8(at);
      at += 1;
      let local: number;
      let compressedTs: number | null = null;
      if (header & 0x80) {
        local = (header >> 5) & 0x03;
        const timeOffset = header & 0x1f;
        compressedTs = lastTs + ((timeOffset - (lastTs & 0x1f)) & 0x1f);
      } else if (header & 0x40) {
        const littleEndian = view.getUint8(at + 1) === 0;
        const global = view.getUint16(at + 2, littleEndian);
        const count = view.getUint8(at + 4);
        at += 5;
        const fields: FieldDef[] = [];
        for (let index = 0; index < count; index += 1) {
          fields.push({ num: view.getUint8(at), size: view.getUint8(at + 1) });
          at += 3;
        }
        let devSize = 0;
        if (header & 0x20) {
          const devCount = view.getUint8(at);
          at += 1;
          for (let index = 0; index < devCount; index += 1) {
            devSize += view.getUint8(at + 1);
            at += 3;
          }
        }
        definitions.set(header & 0x0f, { global, littleEndian, fields, devSize });
        continue;
      } else {
        local = header & 0x0f;
      }

      const definition = definitions.get(local);
      if (!definition) throw new Error('FIT data message before its definition.');
      let lat: number | null = null;
      let lng: number | null = null;
      let ele: number | null = null;
      let enhancedEle: number | null = null;
      let ts: number | null = compressedTs;
      for (const field of definition.fields) {
        const le = definition.littleEndian;
        if (field.num === FIELD_TIMESTAMP && field.size === 4) {
          const value = readInt(view, at, 4, le, false);
          if (value != null) {
            ts = value;
            lastTs = value;
          }
        } else if (definition.global === RECORD_MESSAGE) {
          if (field.num === FIELD_LAT && field.size === 4) lat = readInt(view, at, 4, le, true);
          else if (field.num === FIELD_LNG && field.size === 4) lng = readInt(view, at, 4, le, true);
          else if (field.num === FIELD_ALTITUDE && field.size === 2) ele = readInt(view, at, 2, le, false);
          else if (field.num === FIELD_ENHANCED_ALTITUDE && field.size === 4) enhancedEle = readInt(view, at, 4, le, false);
        }
        at += field.size;
      }
      at += definition.devSize;
      if (compressedTs != null) lastTs = compressedTs;

      if (definition.global !== RECORD_MESSAGE || lat == null || lng == null) continue;
      const latDeg = lat * SEMICIRCLE_TO_DEG;
      const lngDeg = lng * SEMICIRCLE_TO_DEG;
      if (latDeg < -90 || latDeg > 90 || lngDeg < -180 || lngDeg > 180) continue;
      const raw = enhancedEle ?? ele;
      points.push({ lat: latDeg, lng: lngDeg, ele: raw == null ? null : raw / 5 - 500 });
      if (ts != null) {
        if (firstTs == null) firstTs = ts;
        lastPointTs = ts;
      }
    }
    // Skip the 2-byte CRC; another FIT file may be chained after it.
    offset = end + 2;
  }

  const iso = (ts: number | null) => (ts == null ? null : new Date((ts + FIT_EPOCH_S) * 1000).toISOString());
  return { points, startedAt: iso(firstTs), endedAt: iso(lastPointTs) };
}

/** A FIT file as the same packed route a GPX upload makes. Null when it has no route. */
export function packFitTrack(bytes: Uint8Array): PackedTrack | null {
  let parsed: FitTrack;
  try {
    parsed = parseFit(bytes);
  } catch {
    return null;
  }
  if (parsed.points.length < 2) return null;
  const stats = trackStats(parsed.points);
  return {
    name: null,
    points: simplifyForStorage(parsed.points),
    distanceM: stats.distanceM,
    elevGainM: stats.elevGainM,
    startedAt: parsed.startedAt,
    endedAt: parsed.endedAt,
  };
}
