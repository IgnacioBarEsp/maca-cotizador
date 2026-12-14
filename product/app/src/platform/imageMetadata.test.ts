// Quitar EXIF y GPS de las fotos antes de guardarlas (#92, P-26). Bytes sintéticos, sin fotos reales.
import { describe, expect, it } from 'vitest';
import { stripImageMetadata } from './imageMetadata';

const b64 = (bytes: number[]) => btoa(String.fromCharCode(...bytes));
const bytesOf = (base64: string) => [...atob(base64)].map((char) => char.charCodeAt(0));
const text = (value: string) => [...value].map((char) => char.charCodeAt(0));
const latin = (bytes: number[]) => String.fromCharCode(...bytes);
const segment = (marker: number, payload: number[]) => [0xff, marker, (payload.length + 2) >> 8, (payload.length + 2) & 0xff, ...payload];
const GPS = text('Exif\0\0GPSLatitude 19.4326 N');

describe('stripImageMetadata', () => {
  it('JPEG: quita APP1 (EXIF con GPS, XMP) y APP13, y deja JFIF, el perfil de color y la imagen', () => {
    const jfif = segment(0xe0, text('JFIF\0'));
    const icc = segment(0xe2, text('ICC_PROFILE\0'));
    const scan = [0xff, 0xda, 0x00, 0x02, 1, 2, 3, 0xff, 0xd9];
    const input = [0xff, 0xd8, ...jfif, ...segment(0xe1, GPS), ...segment(0xe1, text('http://ns.adobe.com/xap/')), ...segment(0xed, text('Photoshop 3.0')), ...icc, ...scan];
    const out = bytesOf(stripImageMetadata(b64(input)));
    expect(out).toEqual([0xff, 0xd8, ...jfif, ...icc, ...scan]);
    expect(latin(out)).not.toContain('GPS');
  });

  it('WebP: quita los bloques EXIF y XMP, limpia sus banderas y corrige el tamaño RIFF', () => {
    const chunk = (id: string, payload: number[]) => [...text(id), payload.length & 0xff, 0, 0, 0, ...payload, ...(payload.length % 2 ? [0] : [])];
    const vp8x = chunk('VP8X', [0x0c | 0x10, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const image = chunk('VP8L', [1, 2, 3, 4, 5]);
    const body = [...text('WEBP'), ...vp8x, ...image, ...chunk('EXIF', GPS), ...chunk('XMP ', text('<x/>'))];
    const input = [...text('RIFF'), body.length & 0xff, (body.length >> 8) & 0xff, 0, 0, ...body];
    const out = bytesOf(stripImageMetadata(b64(input)));
    const size = out[4]! | (out[5]! << 8);
    expect(size).toBe(out.length - 8);
    expect(out[20]).toBe(0x10);
    expect(latin(out)).not.toMatch(/EXIF|XMP |GPS/);
    expect(latin(out)).toContain('VP8L');
  });

  it('JPEG: quita EXIF entre los escaneos y descarta todos los bytes después de EOI', () => {
    const scan = segment(0xda, []);
    const pixels = [1, 0xff, 0x00, 0xd9, 0xff, 0xd0, 2];
    const eoi = [0xff, 0xd9];
    const input = [0xff, 0xd8, ...scan, ...pixels, ...segment(0xe1, GPS), ...scan, 3, ...eoi, ...GPS];
    expect(bytesOf(stripImageMetadata(b64(input)))).toEqual([0xff, 0xd8, ...scan, ...pixels, ...scan, 3, ...eoi]);
  });

  it('rechaza formatos desconocidos y fotos truncadas con un mensaje para reintentar', () => {
    for (const invalid of [
      '!',
      b64([1, 2, 3]),
      b64([0xff, 0xd8, 0xff, 0xe1, 0xff, 0xff]),
      b64([0xff, 0xd8, ...segment(0xda, []), 1, 2]),
      b64([...text('RIFF'), 13, 0, 0, 0, ...text('WEBP'), ...text('EXIF'), 1, 0, 0, 0, 0]),
    ]) {
      expect(() => stripImageMetadata(invalid)).toThrow('No se pudo preparar la foto. Prueba de nuevo o elige otra.');
    }
  });
});
