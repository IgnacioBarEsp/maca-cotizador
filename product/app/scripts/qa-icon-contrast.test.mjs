// La banda PRUEBAS del ícono de QA (texto blanco) necesita contraste de 4.5:1 o más (WCAG AA, texto normal).
// Lee los PNG sin dependencias: color más frecuente fuera del fondo oscuro = color de la banda.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateSync } from 'node:zlib';
import { describe, it } from 'node:test';

const QA = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'qa');

/** Decodes an 8-bit RGB or RGBA, non-interlaced PNG into rows of pixels. */
function decodePng(file) {
  const data = readFileSync(file);
  let offset = 8;
  let width = 0;
  let height = 0;
  let channels = 0;
  const idat = [];
  while (offset < data.length) {
    const length = data.readUInt32BE(offset);
    const type = data.toString('ascii', offset + 4, offset + 8);
    const body = data.subarray(offset + 8, offset + 8 + length);
    if (type === 'IHDR') {
      width = body.readUInt32BE(0);
      height = body.readUInt32BE(4);
      assert.equal(body[8], 8, 'solo 8 bits por canal');
      channels = { 2: 3, 6: 4 }[body[9]];
      assert.ok(channels, 'solo RGB o RGBA');
      assert.equal(body[12], 0, 'sin entrelazado');
    }
    if (type === 'IDAT') idat.push(body);
    offset += 12 + length;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const pixels = Buffer.alloc(height * stride);
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x += 1) {
      const value = raw[y * (stride + 1) + 1 + x];
      const a = x >= channels ? pixels[y * stride + x - channels] : 0;
      const b = y > 0 ? pixels[(y - 1) * stride + x] : 0;
      const c = x >= channels && y > 0 ? pixels[(y - 1) * stride + x - channels] : 0;
      const p = a + b - c;
      const pa = Math.abs(p - a);
      const pb = Math.abs(p - b);
      const pc = Math.abs(p - c);
      const paeth = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      const predictor = [0, a, b, (a + b) >> 1, paeth][filter];
      pixels[y * stride + x] = (value + predictor) & 0xff;
    }
  }
  return { width, height, channels, pixels };
}

const luminance = ([r, g, b]) => {
  const linear = (v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
};
const contrast = (one, two) => {
  const [hi, lo] = [luminance(one), luminance(two)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

function bandColor(file) {
  const { pixels, channels } = decodePng(file);
  const counts = new Map();
  for (let index = 0; index < pixels.length; index += channels) {
    const key = `${pixels[index]},${pixels[index + 1]},${pixels[index + 2]}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const [background, band] = [...counts.entries()].sort((x, y) => y[1] - x[1]).map(([key]) => key.split(',').map(Number));
  return { background, band };
}

describe('ícono de la app de pruebas', () => {
  for (const name of ['icon.png', 'android-icon-background.png']) {
    it(`${name}: texto blanco sobre la banda con 4.5:1 o más`, () => {
      const { background, band } = bandColor(join(QA, name));
      assert.ok(contrast([255, 255, 255], band) >= 4.5, `contraste ${contrast([255, 255, 255], band).toFixed(2)}:1 con la banda ${band}`);
      assert.ok(contrast([255, 255, 255], background) >= 4.5);
    });
  }
});
