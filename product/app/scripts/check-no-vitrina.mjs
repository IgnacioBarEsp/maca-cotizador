// La vitrina del sistema base solo existe en desarrollo y en QA (EXPO_PUBLIC_VITRINA=1). Este paso revisa el paquete web
// ya exportado: si la variable no está en 1 y el código de la vitrina entró de todos modos (por ejemplo, una exportación
// que reutilizó la caché de Metro sin `--clear`), falla. Revisión de Astra, #401 Minor 6.
// Uso: node scripts/check-no-vitrina.mjs [carpeta-exportada]   (por omisión, dist)
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

export const VITRINA_MARKER = 'Vitrina · sistema base';
// El minificador puede escribir el punto medio como \u00b7 o \xb7.
const MARKER = /Vitrina (?:·|\\u00[bB]7|\\x[bB]7) sistema base/;

export function filesUnder(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? filesUnder(path) : [path];
  });
}

export function vitrinaLeaks(dir, flag) {
  if (flag === '1') return [];
  return filesUnder(dir).filter((path) => path.endsWith('.js') && MARKER.test(readFileSync(path, 'utf8')));
}

if (process.argv[1]?.endsWith('check-no-vitrina.mjs')) {
  const dir = resolve(process.argv[2] ?? 'dist');
  const leaks = vitrinaLeaks(dir, process.env.EXPO_PUBLIC_VITRINA);
  if (leaks.length) {
    console.error(`La vitrina entró al paquete sin EXPO_PUBLIC_VITRINA=1: ${leaks.join(', ')}. Exporta con --clear.`);
    process.exitCode = 1;
  } else {
    console.log(process.env.EXPO_PUBLIC_VITRINA === '1' ? 'Exportación de QA: la vitrina puede ir.' : 'Sin vitrina en el paquete.');
  }
}
