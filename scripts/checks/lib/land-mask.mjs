// ==============================================================
// The app's land mask, read in Node with no dependencies.
//
// src/vendor/assets/land-mask.png is a 3600 x 1800 equirectangular
// picture of the earth: black is water, white is land. The app reads it
// in a canvas (src/js/geo.js); the checks read the same file here, so a
// coordinate is judged by exactly the map the app uses.
//
// Decodes 8-bit grayscale, non-interlaced PNG only, which is what the
// file is, and refuses anything else rather than guessing.
// ==============================================================
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

export function loadMask(path) {
  const buf = readFileSync(path);
  let off = 8, width = 0, height = 0, depth = 0, color = 0, interlace = 0;
  const idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString('ascii', off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0); height = data.readUInt32BE(4);
      depth = data[8]; color = data[9]; interlace = data[12];
    } else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    off += 12 + len;
  }
  if (depth !== 8 || color !== 0 || interlace !== 0) throw new Error('land mask is not 8-bit grayscale, non-interlaced');
  const raw = inflateSync(Buffer.concat(idat));
  const px = Buffer.alloc(width * height);
  let prev = Buffer.alloc(width);
  for (let y = 0; y < height; y++) {
    const ft = raw[y * (width + 1)];
    const line = raw.subarray(y * (width + 1) + 1, (y + 1) * (width + 1));
    const out = Buffer.alloc(width);
    for (let x = 0; x < width; x++) {
      const a = x ? out[x - 1] : 0, b = prev[x], c = x ? prev[x - 1] : 0;
      let v = line[x];
      if (ft === 1) v += a;
      else if (ft === 2) v += b;
      else if (ft === 3) v += (a + b) >> 1;
      else if (ft === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      out[x] = v & 255;
    }
    out.copy(px, y * width);
    prev = out;
  }
  const toPx = (lat, lng) => {
    let x = Math.round(((lng + 180) / 360) * width);
    x = ((x % width) + width) % width;
    let y = Math.round(((90 - lat) / 180) * height);
    y = Math.max(0, Math.min(height - 1, y));
    return [x, y];
  };
  const isWater = (lat, lng) => { const [x, y] = toPx(lat, lng); return px[y * width + x] < 128; };
  // Distance in km from a point to the nearest water pixel (0 when on water).
  const kmToWater = (lat, lng, maxKm = 300) => {
    if (isWater(lat, lng)) return 0;
    const [x, y] = toPx(lat, lng);
    const kmPx = 40075 / width;
    for (let r = 1; r <= Math.round(maxKm / kmPx); r++) {
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const ax = (((x + dx) % width) + width) % width, ay = y + dy;
        if (ay < 0 || ay >= height) continue;
        if (px[ay * width + ax] < 128) return Math.round(r * kmPx);
      }
    }
    return Infinity;
  };
  return { width, height, isWater, kmToWater };
}
