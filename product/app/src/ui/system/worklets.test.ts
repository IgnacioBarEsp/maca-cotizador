// Montaje nativo (revisión de Astra, #401 Major 1): en Android y iPhone, el plugin de worklets copia al hilo de la UI lo
// que cada `useAnimatedStyle` captura. Una función JS común capturada así no existe en ese hilo y llamarla rompe el
// montaje (`remoteFunctionUnpacker.native.ts`). Las pruebas con dobles no lo ven: esta compila cada archivo del sistema
// base con la configuración de Babel real, como lo hace Metro para Android, y revisa qué captura cada worklet.
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const app = resolve(__dirname, '../../..');
const require = createRequire(join(app, 'package.json'));
interface Babel {
  transformSync(code: string, options: Record<string, unknown>): { code?: string | null } | null;
}
const babel = require('@babel/core') as Babel;

/** Lo que Metro hace para Android: la misma configuración de Babel, con la plataforma de teléfono. */
function compileForAndroid(file: string): string {
  const out = babel.transformSync(readFileSync(file, 'utf8'), {
    filename: file, cwd: app, root: app, caller: { name: 'metro', platform: 'android', bundler: 'metro', isDev: false },
  });
  return out?.code ?? '';
}

/** Cada worklet: su nombre y lo que captura, con la expresión de origen (`_motion.pressScale`, `pressed`…). */
export function workletCaptures(code: string): { worklet: string; captures: Record<string, string> }[] {
  const found: { worklet: string; captures: Record<string, string> }[] = [];
  for (const match of code.matchAll(/function (\w+)Factory\([^)]*\)\{[\s\S]*?\}\(\{([^}]*)\}\)/g)) {
    const captures: Record<string, string> = {};
    for (const entry of (match[2] ?? '').split(',')) {
      const [key, value] = entry.split(':').map((part) => part.trim());
      if (!key || key.startsWith('_worklet_')) continue;
      captures[key] = value ?? key;
    }
    found.push({ worklet: match[1] ?? '', captures });
  }
  return found;
}

/** `_motion` → './motion', según los `require` que dejó Babel. */
function moduleAliases(code: string): Record<string, string> {
  const aliases: Record<string, string> = {};
  for (const match of code.matchAll(/var (\w+)=(?:_interopRequire\w*\()?require\("([^"]+)"\)/g)) if (match[1] && match[2]) aliases[match[1]] = match[2];
  return aliases;
}

/** ¿El nombre es una función de nuestro código (exportada o local) que no se declaró como worklet? */
function isPlainFunction(source: string, name: string): boolean {
  const declared = new RegExp(`(?:export\\s+)?function\\s+${name}\\s*[(<]|(?:export\\s+)?const\\s+${name}\\s*=\\s*(?:\\([^)]*\\)|\\w+)\\s*=>`);
  const match = declared.exec(source);
  if (!match) return false;
  const body = source.slice(match.index, match.index + 400);
  return !/['"]worklet['"]/.test(body);
}

function badCaptures(file: string): string[] {
  const code = compileForAndroid(file);
  const own = readFileSync(file, 'utf8');
  const aliases = moduleAliases(code);
  const bad: string[] = [];
  for (const { worklet, captures } of workletCaptures(code)) {
    for (const [name, origin] of Object.entries(captures)) {
      const [alias = '', member] = origin.split('.');
      const from = member ? aliases[alias] : undefined;
      if (from?.startsWith('.')) {
        const target = resolve(file, '..', from);
        const source = ['.ts', '.tsx'].map((ext) => target + ext).map((path) => { try { return readFileSync(path, 'utf8'); } catch { return ''; } }).join('\n');
        if (member && isPlainFunction(source, member)) bad.push(`${worklet} captura ${from}.${member}`);
      } else if (!member && isPlainFunction(own, name)) {
        bad.push(`${worklet} captura la función local ${name}`);
      }
    }
  }
  return bad;
}

const systemDir = __dirname;
const files = readdirSync(systemDir).filter((name) => name.endsWith('.tsx'));

describe('worklets del sistema base en Android', () => {
  it('la compilación de Android sí genera worklets (si no, esta prueba no probaría nada)', () => {
    const code = compileForAndroid(join(systemDir, 'Button.tsx'));
    expect(code).toContain('__workletHash');
    expect(workletCaptures(code).length).toBeGreaterThan(0);
  });

  it('el detector encuentra una función común capturada (caso negativo)', () => {
    const fake = 'function ATsx1Factory(_ref){}({_worklet_1_init_data,withTiming:_reactNativeReanimated.withTiming,pressScale:_motion.pressScale,pressed})';
    expect(workletCaptures(fake)).toEqual([{ worklet: 'ATsx1', captures: { withTiming: '_reactNativeReanimated.withTiming', pressScale: '_motion.pressScale', pressed: 'pressed' } }]);
    expect(isPlainFunction('export function pressScale(pressed: boolean) { return 1; }', 'pressScale')).toBe(true);
    expect(isPlainFunction("export function pressScale(pressed: boolean) { 'worklet'; return 1; }", 'pressScale')).toBe(false);
  });

  it.each(files)('%s: ningún worklet captura una función JS común', (name) => {
    expect(badCaptures(join(systemDir, name))).toEqual([]);
  });
});
