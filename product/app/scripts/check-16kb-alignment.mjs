// Checks 16 KB page-size compatibility of an Android APK (task 7.3), without the Android SDK:
// - every PT_LOAD segment of each arm64-v8a / x86_64 native library must be aligned to >= 16 KB;
// - a library stored uncompressed must also start at a 16 KB boundary inside the APK.
// Usage: node scripts/check-16kb-alignment.mjs <file.apk outside the repository>
//        node scripts/check-16kb-alignment.mjs --self-test
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const PAGE = 16384;
const LIBRARY = /^lib\/(arm64-v8a|x86_64)\/[^/]+\.so$/;

export function zipEntries(buffer) {
  let eocd = -1;
  for (let i = buffer.length - 22; i >= Math.max(0, buffer.length - 65557); i -= 1) {
    if (buffer.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error('No es un ZIP/APK válido (sin directorio central).');
  const count = buffer.readUInt16LE(eocd + 10);
  let offset = buffer.readUInt32LE(eocd + 16);
  const entries = [];
  for (let index = 0; index < count; index += 1) {
    if (buffer.readUInt32LE(offset) !== 0x02014b50) throw new Error('Directorio central dañado.');
    const method = buffer.readUInt16LE(offset + 10);
    const compressedSize = buffer.readUInt32LE(offset + 20);
    const nameLength = buffer.readUInt16LE(offset + 28);
    const extraLength = buffer.readUInt16LE(offset + 30);
    const commentLength = buffer.readUInt16LE(offset + 32);
    const localOffset = buffer.readUInt32LE(offset + 42);
    const name = buffer.toString('utf8', offset + 46, offset + 46 + nameLength);
    const localName = buffer.readUInt16LE(localOffset + 26);
    const localExtra = buffer.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + localName + localExtra;
    entries.push({ name, method, dataStart, data: buffer.subarray(dataStart, dataStart + compressedSize) });
    offset += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

export function loadAlignments(elf) {
  if (elf.readUInt32BE(0) !== 0x7f454c46 || elf[4] !== 2 || elf[5] !== 1) throw new Error('No es un ELF de 64 bits little-endian.');
  const phoff = Number(elf.readBigUInt64LE(32));
  const phentsize = elf.readUInt16LE(54);
  const phnum = elf.readUInt16LE(56);
  const aligns = [];
  for (let index = 0; index < phnum; index += 1) {
    const header = phoff + index * phentsize;
    if (elf.readUInt32LE(header) === 1) aligns.push(Number(elf.readBigUInt64LE(header + 48)));
  }
  return aligns;
}

export function checkApk(buffer) {
  const libraries = zipEntries(buffer)
    .filter((entry) => LIBRARY.test(entry.name))
    .map((entry) => {
      const stored = entry.method === 0;
      const elf = stored ? entry.data : zlib.inflateRawSync(entry.data);
      const aligns = loadAlignments(elf);
      const minAlign = aligns.length > 0 ? Math.min(...aligns) : 0;
      const zipAligned = stored ? entry.dataStart % PAGE === 0 : null;
      return { name: entry.name, stored, minAlign, zipAligned, ok: minAlign >= PAGE && zipAligned !== false };
    });
  return { libraries, ok: libraries.length > 0 && libraries.every((library) => library.ok) };
}

// ---------- self-test: synthetic APKs with passing and failing libraries ----------
function elf64(align) {
  const elf = Buffer.alloc(64 + 56);
  elf.writeUInt32BE(0x7f454c46, 0);
  elf[4] = 2;
  elf[5] = 1;
  elf[6] = 1;
  elf.writeUInt16LE(3, 16);
  elf.writeUInt16LE(183, 18);
  elf.writeBigUInt64LE(64n, 32);
  elf.writeUInt16LE(64, 52);
  elf.writeUInt16LE(56, 54);
  elf.writeUInt16LE(1, 56);
  elf.writeUInt32LE(1, 64);
  elf.writeBigUInt64LE(BigInt(align), 64 + 48);
  return elf;
}

function zip(files) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const file of files) {
    const name = Buffer.from(file.name);
    const data = file.stored ? file.content : zlib.deflateRawSync(file.content);
    const crc = zlib.crc32(file.content);
    const headerSize = 30 + name.length;
    const padding = file.stored && file.align ? (PAGE - ((offset + headerSize) % PAGE)) % PAGE : 0;
    const local = Buffer.alloc(headerSize + padding);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(file.stored ? 0 : 8, 8);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(file.content.length, 22);
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(padding, 28);
    name.copy(local, 30);
    const central = Buffer.alloc(46 + name.length);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(file.stored ? 0 : 8, 10);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(file.content.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(offset, 42);
    name.copy(central, 46);
    locals.push(local, data);
    centrals.push(central);
    offset += local.length + data.length;
  }
  const directory = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, directory, end]);
}

function selfTest() {
  const good = checkApk(
    zip([
      { name: 'AndroidManifest.xml', content: Buffer.from('x'), stored: false },
      { name: 'lib/arm64-v8a/libbien.so', content: elf64(PAGE), stored: false },
      { name: 'lib/arm64-v8a/libalineada.so', content: elf64(PAGE), stored: true, align: true },
    ]),
  );
  const badElf = checkApk(zip([{ name: 'lib/arm64-v8a/libvieja.so', content: elf64(4096), stored: false }]));
  const badZip = checkApk(zip([{ name: 'lib/arm64-v8a/libsinalinear.so', content: elf64(PAGE), stored: true, align: false }]));
  const results = [
    ['APK con librerías alineadas pasa', good.ok === true && good.libraries.length === 2],
    ['una librería con segmentos de 4 KB falla', badElf.ok === false && badElf.libraries[0]?.minAlign === 4096],
    ['una librería sin comprimir fuera del límite de 16 KB falla', badZip.ok === false && badZip.libraries[0]?.zipAligned === false],
  ];
  for (const [name, ok] of results) console.log(`${ok ? 'OK  ' : 'FALLA'} ${name}`);
  if (results.some(([, ok]) => !ok)) process.exit(1);
  console.log('AUTOPRUEBA PASA');
}

if (process.argv[2] === '--self-test') {
  selfTest();
} else {
  const file = process.argv[2];
  if (!file || !fs.existsSync(file)) {
    console.error('Uso: node scripts/check-16kb-alignment.mjs <archivo.apk fuera del repositorio>');
    process.exit(1);
  }
  const repoRoot = path.resolve(import.meta.dirname, '../../../..');
  if (!path.relative(repoRoot, path.resolve(file)).startsWith('..')) {
    console.error('FALLA: el APK debe estar fuera del repositorio.');
    process.exit(1);
  }
  const result = checkApk(fs.readFileSync(file));
  for (const library of result.libraries) {
    console.log(
      `${library.ok ? 'ok   ' : 'FALLA'} ${library.name} · alineación mínima ${library.minAlign} · ${library.stored ? `sin comprimir${library.zipAligned ? ', alineada en el APK' : ', NO alineada en el APK'}` : 'comprimida'}`,
    );
  }
  if (result.libraries.length === 0) console.log('FALLA: el APK no tiene librerías arm64-v8a ni x86_64.');
  console.log(result.ok ? `PASA: ${result.libraries.length} librerías compatibles con páginas de 16 KB.` : 'FALLA: hay librerías incompatibles con páginas de 16 KB.');
  process.exit(result.ok ? 0 : 1);
}
