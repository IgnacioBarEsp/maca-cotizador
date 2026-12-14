// Removes the camera metadata (EXIF, with the GPS position, XMP and IPTC) from a compressed photo before it is kept
// (#92, P-26: the client's reference photos must not carry where they were taken). Re-encoding usually drops it
// already; this strips metadata without touching pixels and rejects unreadable files.

function toBytes(base64: string): Uint8Array {
  const raw = atob(base64);
  const bytes = new Uint8Array(raw.length);
  for (let at = 0; at < raw.length; at += 1) bytes[at] = raw.charCodeAt(at);
  return bytes;
}

function toBase64(bytes: Uint8Array): string {
  let raw = '';
  for (let at = 0; at < bytes.length; at += 0x8000) raw += String.fromCharCode(...bytes.subarray(at, at + 0x8000));
  return btoa(raw);
}

/** JPEG: drops APP1 (EXIF and XMP) and APP13 (IPTC) segments; APP0 (JFIF) and APP2 (color profile) stay. */
function stripJpeg(bytes: Uint8Array): Uint8Array | null {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  const kept: Uint8Array[] = [bytes.subarray(0, 2)];
  let at = 2;
  let inScan = false;
  let sawScan = false;
  while (at < bytes.length) {
    const start = inScan ? bytes.indexOf(0xff, at) : at;
    if (start < 0 || bytes[start] !== 0xff) return null;
    let code = start + 1;
    while (bytes[code] === 0xff) code += 1;
    const marker = bytes[code];
    if (marker === undefined) return null;

    // Stuffed bytes and restart markers belong to the scan. Other markers end it.
    const scanMarker = marker === 0x00 || (marker >= 0xd0 && marker <= 0xd7);
    if (inScan) {
      kept.push(bytes.subarray(at, scanMarker ? code + 1 : start));
      if (scanMarker) {
        at = code + 1;
        continue;
      }
      inScan = false;
    }
    if (marker === 0xd9) {
      if (!sawScan) return null;
      kept.push(bytes.subarray(start, code + 1));
      return join(kept);
    }
    if (scanMarker || marker === 0xd8 || code + 2 >= bytes.length) return null;
    const length = (bytes[code + 1]! << 8) | bytes[code + 2]!;
    const end = code + 1 + length;
    if (length < 2 || end > bytes.length) return null;
    if (marker !== 0xe1 && marker !== 0xed) kept.push(bytes.subarray(start, end));
    if (marker === 0xda) {
      inScan = true;
      sawScan = true;
    }
    at = end;
  }
  return null;
}

const ascii = (bytes: Uint8Array, at: number) => String.fromCharCode(...bytes.subarray(at, at + 4));

/** WebP: drops the EXIF and XMP chunks, clears their flags in VP8X and fixes the RIFF size. */
function stripWebp(bytes: Uint8Array): Uint8Array | null {
  if (ascii(bytes, 0) !== 'RIFF' || ascii(bytes, 8) !== 'WEBP') return null;
  const sizes = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (sizes.getUint32(4, true) + 8 !== bytes.length) return null;
  const kept: Uint8Array[] = [];
  let at = 12;
  while (at + 8 <= bytes.length) {
    const id = ascii(bytes, at);
    const size = sizes.getUint32(at + 4, true);
    const end = at + 8 + size + (size % 2);
    if (end > bytes.length || (id === 'VP8X' && size !== 10)) return null;
    if (id !== 'EXIF' && id !== 'XMP ') {
      const chunk = bytes.slice(at, end);
      if (id === 'VP8X') chunk[8] = chunk[8]! & ~0x0c;
      kept.push(chunk);
    }
    at = end;
  }
  if (at !== bytes.length) return null;
  const body = join(kept);
  const out = new Uint8Array(12 + body.length);
  out.set(bytes.subarray(0, 12));
  out.set(body, 12);
  const riff = out.length - 8;
  out[4] = riff & 0xff; out[5] = (riff >> 8) & 0xff; out[6] = (riff >> 16) & 0xff; out[7] = (riff >>> 24) & 0xff;
  return out;
}

function join(parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let at = 0;
  for (const part of parts) { out.set(part, at); at += part.length; }
  return out;
}

export function stripImageMetadata(base64: string): string {
  try {
    const bytes = toBytes(base64);
    const clean = stripJpeg(bytes) ?? stripWebp(bytes);
    if (clean) return toBase64(clean);
  } catch {
    // Invalid base64 or unreadable image bytes.
  }
  throw new Error('No se pudo preparar la foto. Prueba de nuevo o elige otra.');
}
