/**
 * A small, dependency-free animated GIF encoder.
 *
 * Every frame is quantised to one shared palette and delta-coded against the
 * frame before it (unchanged pixels are written as the transparent index), so
 * the long, still "reading" beat of a card costs almost nothing.
 */

interface Box {
  colors: number[]; // flat r,g,b triples (0..255)
  rMin: number; rMax: number;
  gMin: number; gMax: number;
  bMin: number; bMax: number;
}

function boxOf(colors: number[]): Box {
  let rMin = 255, rMax = 0, gMin = 255, gMax = 0, bMin = 255, bMax = 0;
  for (let i = 0; i < colors.length; i += 3) {
    const r = colors[i], g = colors[i + 1], b = colors[i + 2];
    if (r < rMin) rMin = r;
    if (r > rMax) rMax = r;
    if (g < gMin) gMin = g;
    if (g > gMax) gMax = g;
    if (b < bMin) bMin = b;
    if (b > bMax) bMax = b;
  }
  return { colors, rMin, rMax, gMin, gMax, bMin, bMax };
}

function boxScore(box: Box): number {
  return Math.max(box.rMax - box.rMin, box.gMax - box.gMin, box.bMax - box.bMin);
}

/** Median-cut palette from sampled RGB triples. Returns 3*count bytes. */
export function buildPalette(samples: number[], maxColors = 255): Uint8Array {
  const total = Math.floor(samples.length / 3);
  if (total === 0) {
    const single = new Uint8Array(3);
    single[0] = 18; single[1] = 11; single[2] = 43;
    return single;
  }
  const boxes: Box[] = [boxOf(samples.slice())];

  while (boxes.length < maxColors) {
    let pick = -1;
    let best = 0;
    for (let i = 0; i < boxes.length; i += 1) {
      if (boxes[i].colors.length < 12) continue; // fewer than 4 colours: not worth splitting
      const score = boxScore(boxes[i]);
      if (score > best) {
        best = score;
        pick = i;
      }
    }
    if (pick < 0 || best < 8) break;

    const box = boxes[pick];
    const useR = box.rMax - box.rMin >= box.gMax - box.gMin && box.rMax - box.rMin >= box.bMax - box.bMin;
    const useG = !useR && box.gMax - box.gMin >= box.bMax - box.bMin;
    const channel = useR ? 0 : useG ? 1 : 2;
    const order: number[] = [];
    for (let i = 0; i < box.colors.length; i += 3) order.push(i);
    order.sort((a, b) => box.colors[a + channel] - box.colors[b + channel]);
    const mid = Math.max(1, Math.floor(order.length / 2));
    const left: number[] = [];
    const right: number[] = [];
    for (let i = 0; i < order.length; i += 1) {
      const at = order[i];
      const target = i < mid ? left : right;
      target.push(box.colors[at], box.colors[at + 1], box.colors[at + 2]);
    }
    if (left.length && right.length) {
      boxes[pick] = boxOf(left);
      boxes.push(boxOf(right));
    } else {
      break;
    }
  }

  const palette = new Uint8Array(boxes.length * 3);
  boxes.forEach((box, index) => {
    let r = 0, g = 0, b = 0;
    const n = box.colors.length / 3;
    for (let i = 0; i < box.colors.length; i += 3) {
      r += box.colors[i];
      g += box.colors[i + 1];
      b += box.colors[i + 2];
    }
    palette[index * 3] = Math.round(r / n);
    palette[index * 3 + 1] = Math.round(g / n);
    palette[index * 3 + 2] = Math.round(b / n);
  });
  return palette;
}

/** 5-bit-per-channel lookup table from RGB to the nearest palette index. */
function buildLookup(palette: Uint8Array): Uint8Array {
  const count = palette.length / 3;
  const lut = new Uint8Array(32768);
  for (let r = 0; r < 32; r += 1) {
    for (let g = 0; g < 32; g += 1) {
      for (let b = 0; b < 32; b += 1) {
        const R = r * 8 + 4, G = g * 8 + 4, B = b * 8 + 4;
        let best = 0;
        let bestDist = Infinity;
        for (let i = 0; i < count; i += 1) {
          const dr = R - palette[i * 3];
          const dg = G - palette[i * 3 + 1];
          const db = B - palette[i * 3 + 2];
          const dist = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11;
          if (dist < bestDist) {
            bestDist = dist;
            best = i;
          }
        }
        lut[(r << 10) | (g << 5) | b] = best;
      }
    }
  }
  return lut;
}

const BAYER = [
  0, 32, 8, 40, 2, 34, 10, 42,
  48, 16, 56, 24, 50, 18, 58, 26,
  12, 44, 4, 36, 14, 46, 6, 38,
  60, 28, 52, 20, 62, 30, 54, 22,
  3, 35, 11, 43, 1, 33, 9, 41,
  51, 19, 59, 27, 49, 17, 57, 25,
  15, 47, 7, 39, 13, 45, 5, 37,
  63, 31, 55, 23, 61, 29, 53, 21,
];

class ByteWriter {
  bytes: number[] = [];

  push(value: number): void {
    this.bytes.push(value & 0xff);
  }

  pushShort(value: number): void {
    this.bytes.push(value & 0xff, (value >> 8) & 0xff);
  }

  pushString(text: string): void {
    for (let i = 0; i < text.length; i += 1) this.bytes.push(text.charCodeAt(i) & 0xff);
  }
}

/** LZW as specified by GIF89a; output is written into 255-byte sub-blocks. */
function writeLzw(indices: Uint8Array, minCodeSize: number, out: ByteWriter): void {
  const clearCode = 1 << minCodeSize;
  const endCode = clearCode + 1;
  let codeSize = minCodeSize + 1;
  let nextCode = endCode + 1;
  const dict = new Map<number, number>();

  const blocks: number[] = [];
  let bitBuffer = 0;
  let bitCount = 0;

  const flush = () => {
    while (bitCount >= 8) {
      blocks.push(bitBuffer & 0xff);
      bitBuffer >>= 8;
      bitCount -= 8;
    }
  };

  const emit = (code: number) => {
    bitBuffer |= code << bitCount;
    bitCount += codeSize;
    flush();
  };

  out.push(minCodeSize);
  emit(clearCode);

  if (indices.length > 0) {
    let prefix = indices[0];
    for (let i = 1; i < indices.length; i += 1) {
      const value = indices[i];
      const key = (prefix << 8) | value;
      const found = dict.get(key);
      if (found !== undefined) {
        prefix = found;
        continue;
      }
      emit(prefix);
      if (nextCode < 4096) {
        /* The decoder is one entry behind the encoder, so the code width grows
           when the *next* code no longer fits, not when this one is stored. */
        if (nextCode >= 1 << codeSize && codeSize < 12) codeSize += 1;
        dict.set(key, nextCode);
        nextCode += 1;
      } else {
        emit(clearCode);
        dict.clear();
        nextCode = endCode + 1;
        codeSize = minCodeSize + 1;
      }
      prefix = value;
    }
    emit(prefix);
  }

  emit(endCode);
  if (bitCount > 0) {
    blocks.push(bitBuffer & 0xff);
    bitBuffer = 0;
    bitCount = 0;
  }

  for (let i = 0; i < blocks.length; i += 255) {
    const chunk = blocks.slice(i, i + 255);
    out.push(chunk.length);
    for (const byte of chunk) out.push(byte);
  }
  out.push(0);
}

export interface GifOptions {
  /** Frame delay in hundredths of a second. */
  delay: number;
  /** Pixels that never change between frames stay transparent. */
  delta?: boolean;
}

export class GifEncoder {
  private readonly width: number;
  private readonly height: number;
  private readonly delay: number;
  private readonly delta: boolean;
  private readonly palette: Uint8Array;
  private readonly lookup: Uint8Array;
  private readonly frames: { rect: [number, number, number, number]; data: Uint8Array }[] = [];
  private previous: Uint8Array | null = null;

  constructor(width: number, height: number, palette: Uint8Array, options: GifOptions) {
    this.width = width;
    this.height = height;
    this.delay = Math.max(2, Math.round(options.delay));
    this.delta = options.delta !== false;
    this.palette = palette;
    this.lookup = buildLookup(palette);
  }

  /** Quantise one RGBA frame. ImageData.data is accepted directly. */
  addFrame(rgba: Uint8ClampedArray): void {
    const { width, height } = this;
    const count = width * height;
    const indices = new Uint8Array(count);
    const lut = this.lookup;

    for (let y = 0; y < height; y += 1) {
      const row = y * width;
      const bayerRow = (y & 7) << 3;
      for (let x = 0; x < width; x += 1) {
        const p = (row + x) << 2;
        const dither = (BAYER[bayerRow + (x & 7)] / 64 - 0.5) * 12;
        const r = rgba[p] + dither;
        const g = rgba[p + 1] + dither;
        const b = rgba[p + 2] + dither;
        const ri = r < 0 ? 0 : r > 255 ? 31 : r >> 3;
        const gi = g < 0 ? 0 : g > 255 ? 31 : g >> 3;
        const bi = b < 0 ? 0 : b > 255 ? 31 : b >> 3;
        indices[row + x] = lut[(ri << 10) | (gi << 5) | bi] + 1; // 0 is transparent
      }
    }

    const prev = this.previous;
    if (this.delta && prev) {
      const marked = Uint8Array.from(indices);
      let minX = width, minY = height, maxX = -1, maxY = -1;
      for (let y = 0; y < height; y += 1) {
        const row = y * width;
        for (let x = 0; x < width; x += 1) {
          if (indices[row + x] === prev[row + x]) {
            marked[row + x] = 0;
          } else {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      if (maxX < 0) {
        this.frames.push({ rect: [0, 0, 1, 1], data: new Uint8Array([0]) });
      } else {
        const w = maxX - minX + 1;
        const h = maxY - minY + 1;
        const crop = new Uint8Array(w * h);
        for (let y = 0; y < h; y += 1) {
          const from = (minY + y) * width + minX;
          crop.set(marked.subarray(from, from + w), y * w);
        }
        this.frames.push({ rect: [minX, minY, w, h], data: crop });
      }
    } else {
      this.frames.push({ rect: [0, 0, width, height], data: indices });
    }

    /* Keep the full frame: it is the reference the next frame is compared to. */
    this.previous = indices;
  }

  finish(): Blob {
    const out = new ByteWriter();
    out.pushString('GIF89a');
    out.pushShort(this.width);
    out.pushShort(this.height);
    out.push(0xf7); // global colour table, 256 entries, colour resolution 8
    out.push(0); // background colour index
    out.push(0); // pixel aspect ratio
    /* Index 0 is the transparent slot, so the palette starts at entry 1 and
       every quantised value is written as its index plus one. */
    const table = new Uint8Array(256 * 3);
    table.set(this.palette.subarray(0, Math.min(this.palette.length, 255 * 3)), 3);
    for (const byte of table) out.push(byte);

    // Loop forever.
    out.push(0x21); out.push(0xff); out.push(11);
    out.pushString('NETSCAPE2.0');
    out.push(3); out.push(1); out.pushShort(0); out.push(0);

    for (const frame of this.frames) {
      const [x, y, w, h] = frame.rect;
      out.push(0x21); out.push(0xf9); out.push(4);
      out.push(0x05); // disposal: keep the frame, transparency on
      out.pushShort(this.delay);
      out.push(0); // transparent index
      out.push(0);
      out.push(0x2c);
      out.pushShort(x); out.pushShort(y);
      out.pushShort(w); out.pushShort(h);
      out.push(0);
      writeLzw(frame.data, 8, out);
    }

    out.push(0x3b);
    return new Blob([new Uint8Array(out.bytes)], { type: 'image/gif' });
  }
}
