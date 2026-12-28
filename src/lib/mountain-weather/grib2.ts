/**
 * A small GRIB2 reader: just enough to read a few points out of National Blend of Models fields
 * (Lambert conformal grid, complex packing with spatial differencing). Anything else throws.
 */

export type LambertGrid = {
  nx: number;
  ny: number;
  lat1: number;
  lon1: number;
  lonV: number;
  latin1: number;
  latin2: number;
  dx: number;
  dy: number;
  radius: number;
  /** Every second row is stored east to west. */
  zigzag: boolean;
};

type Sections = { grid: DataView; packing: DataView; bitmap: DataView; data: DataView };

/** GRIB2 signed integers keep the sign in the top bit. */
function signed(view: DataView, offset: number, bytes: number): number {
  let value = view.getUint8(offset) & 0x7f;
  for (let i = 1; i < bytes; i++) value = value * 256 + view.getUint8(offset + i);
  return view.getUint8(offset) & 0x80 ? -value : value;
}

function sectionsOf(message: Uint8Array): Sections {
  const view = new DataView(message.buffer, message.byteOffset, message.byteLength);
  if (view.byteLength < 16 || view.getUint32(0) !== 0x47524942 || view.getUint8(7) !== 2) throw new Error('Not a GRIB2 message');
  const found = new Map<number, DataView>();
  let at = 16;
  while (at + 5 <= view.byteLength && view.getUint32(at) !== 0x37373737) {
    const length = view.getUint32(at);
    if (length < 5 || at + length > view.byteLength) throw new Error('GRIB2 message is cut short');
    found.set(view.getUint8(at + 4), new DataView(message.buffer, message.byteOffset + at, length));
    at += length;
  }
  const [grid, packing, bitmap, data] = [3, 5, 6, 7].map((n) => found.get(n));
  if (!grid || !packing || !bitmap || !data) throw new Error('GRIB2 message is missing a section');
  return { grid, packing, bitmap, data };
}

function lambertGrid(s: DataView): LambertGrid {
  if (s.getUint16(12) !== 30) throw new Error(`Unsupported GRIB2 grid 3.${s.getUint16(12)}`);
  const shape = s.getUint8(14);
  let radius: number;
  if (shape === 1) radius = s.getUint32(16) / 10 ** s.getUint8(15);
  else if (shape === 6) radius = 6_371_229;
  else throw new Error(`Unsupported GRIB2 earth shape ${shape}`);
  // Rows from south to north, each west to east unless they zigzag (0x10).
  const scan = s.getUint8(64);
  if (scan !== 0x40 && scan !== 0x50) throw new Error(`Unsupported GRIB2 scan mode ${scan}`);
  return {
    nx: s.getUint32(30),
    ny: s.getUint32(34),
    lat1: signed(s, 38, 4) / 1e6,
    lon1: signed(s, 42, 4) / 1e6,
    lonV: signed(s, 51, 4) / 1e6,
    dx: s.getUint32(55) / 1000,
    dy: s.getUint32(59) / 1000,
    latin1: signed(s, 65, 4) / 1e6,
    latin2: signed(s, 69, 4) / 1e6,
    radius,
    zigzag: scan === 0x50,
  };
}

/** Stored index of the grid point nearest a place, or null when it is off the grid. */
export function nearestGridIndex(g: LambertGrid, lat: number, lng: number): number | null {
  const rad = Math.PI / 180;
  const t = (deg: number) => Math.tan(Math.PI / 4 + (deg * rad) / 2);
  const n =
    Math.abs(g.latin1 - g.latin2) < 1e-9
      ? Math.sin(g.latin1 * rad)
      : Math.log(Math.cos(g.latin1 * rad) / Math.cos(g.latin2 * rad)) / Math.log(t(g.latin2) / t(g.latin1));
  const f = (Math.cos(g.latin1 * rad) * t(g.latin1) ** n) / n;
  const project = (la: number, lo: number) => {
    const rho = (g.radius * f) / t(la) ** n;
    const turn = ((((lo - g.lonV) % 360) + 540) % 360) - 180;
    return { x: rho * Math.sin(n * turn * rad), y: -rho * Math.cos(n * turn * rad) };
  };
  const origin = project(g.lat1, g.lon1);
  const point = project(lat, lng);
  const i = Math.round((point.x - origin.x) / g.dx);
  const j = Math.round((point.y - origin.y) / g.dy);
  if (i < 0 || j < 0 || i >= g.nx || j >= g.ny) return null;
  return j * g.nx + (g.zigzag && j % 2 === 1 ? g.nx - 1 - i : i);
}

/** Reads fixed-width big-endian numbers off a run of bytes. */
class Bits {
  private at: number;
  private held = 0;
  private count = 0;

  constructor(
    private readonly bytes: Uint8Array,
    start: number,
  ) {
    this.at = start;
  }

  read(width: number): number {
    if (width > 24) return this.read(width - 16) * 65_536 + this.read(16);
    while (this.count < width) {
      if (this.at >= this.bytes.length) throw new Error('GRIB2 data section is cut short');
      this.held = ((this.held & 0xffffff) << 8) | this.bytes[this.at++];
      this.count += 8;
    }
    this.count -= width;
    return (this.held >>> this.count) & ((1 << width) - 1);
  }

  /** Drop the rest of a part-read byte. */
  align(): void {
    this.count = 0;
  }
}

/** Values at the given packed positions (sorted, unique); null where the field has no value. */
function unpackAt(packing: DataView, data: DataView, positions: number[]): (number | null)[] {
  const template = packing.getUint16(9);
  const reference = packing.getFloat32(11);
  const scale = 2 ** signed(packing, 15, 2);
  const decimal = 10 ** -signed(packing, 17, 2);
  const refBits = packing.getUint8(19);
  const valueOf = (packed: number) => (reference + packed * scale) * decimal;
  if (template === 0 && refBits === 0) return positions.map(() => valueOf(0));
  if (template !== 3) throw new Error(`Unsupported GRIB2 packing 5.${template}`);

  const missingMode = packing.getUint8(22);
  const groups = packing.getUint32(31);
  if (groups === 0) return positions.map(() => valueOf(0));
  const widthRef = packing.getUint8(35);
  const widthBits = packing.getUint8(36);
  const lengthRef = packing.getUint32(37);
  const lengthStep = packing.getUint8(41);
  const lastLength = packing.getUint32(42);
  const lengthBits = packing.getUint8(46);
  const order = packing.getUint8(47);
  const extra = packing.getUint8(48);
  if (order !== 1 && order !== 2) throw new Error(`Unsupported GRIB2 differencing order ${order}`);

  let at = 5;
  const first: number[] = [];
  for (let i = 0; i < order; i++, at += extra) first.push(extra ? signed(data, at, extra) : 0);
  const minimum = extra ? signed(data, at, extra) : 0;
  at += extra;

  const bits = new Bits(new Uint8Array(data.buffer, data.byteOffset, data.byteLength), at);
  const column = (width: number) => {
    const out = new Uint32Array(groups);
    if (width) for (let i = 0; i < groups; i++) out[i] = bits.read(width);
    bits.align();
    return out;
  };
  const refs = column(refBits);
  const widths = column(widthBits);
  const lengths = column(lengthBits);

  const out: (number | null)[] = [];
  let position = 0;
  let present = 0;
  let previous = 0;
  let beforeThat = 0;
  for (let g = 0; g < groups && out.length < positions.length; g++) {
    const width = widthRef + widths[g];
    const length = g === groups - 1 ? lastLength : lengthRef + lengths[g] * lengthStep;
    // The highest code (and the next one down, in mode 2) marks a missing value.
    const top = 2 ** (width || refBits) - 1;
    for (let k = 0; k < length; k++, position++) {
      const raw = width ? bits.read(width) : 0;
      const code = width ? raw : refs[g];
      const missing = missingMode > 0 && (code === top || (missingMode === 2 && code === top - 1));
      if (!missing) {
        let value: number;
        if (present < order) value = first[present];
        else {
          const step = refs[g] + raw + minimum;
          value = order === 1 ? previous + step : step + 2 * previous - beforeThat;
        }
        beforeThat = previous;
        previous = value;
        present += 1;
      }
      if (position === positions[out.length]) out.push(missing ? null : valueOf(previous));
    }
  }
  if (out.length < positions.length) throw new Error('GRIB2 field ended before the last point');
  return out;
}

/** One field's values at each place, in order; null off the grid or where the field has no value. */
export function readGribPoints(message: Uint8Array, points: { lat: number; lng: number }[]): (number | null)[] {
  const { grid: gridSection, packing, bitmap, data } = sectionsOf(message);
  const grid = lambertGrid(gridSection);
  const cells = points.map((p) => nearestGridIndex(grid, p.lat, p.lng));
  const wanted = [...new Set(cells.filter((c): c is number => c !== null))].sort((a, b) => a - b);

  const positionOf = new Map<number, number>();
  const bitmapKind = bitmap.getUint8(5);
  if (bitmapKind === 255) for (const cell of wanted) positionOf.set(cell, cell);
  else if (bitmapKind === 0) {
    let packed = 0;
    let next = 0;
    for (let cell = 0; next < wanted.length; cell++) {
      const has = (bitmap.getUint8(6 + (cell >> 3)) >> (7 - (cell & 7))) & 1;
      if (cell === wanted[next]) {
        if (has) positionOf.set(cell, packed);
        next += 1;
      }
      packed += has;
    }
  } else throw new Error(`Unsupported GRIB2 bitmap ${bitmapKind}`);

  const positions = wanted.map((c) => positionOf.get(c)).filter((p): p is number => p !== undefined);
  const values = unpackAt(packing, data, positions);
  const valueAt = new Map(positions.map((p, i) => [p, values[i]]));
  return cells.map((cell) => {
    const position = cell === null ? undefined : positionOf.get(cell);
    return position === undefined ? null : (valueAt.get(position) ?? null);
  });
}
