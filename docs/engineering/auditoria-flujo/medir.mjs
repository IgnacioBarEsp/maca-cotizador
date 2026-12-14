// Mediciones locales de la auditoría del flujo (antes y después). Solo corre pruebas y lee tamaños: no cambia archivos versionados.
// Uso, desde la raíz: node docs/engineering/auditoria-flujo/medir.mjs > salida.tsv
// Requiere `npm ci` en la raíz y en product/shared, product/server y product/app.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';

const tareas = [
  ['project-os:check', 'npm run project-os:check', '.'],
  ['design:test', 'npm run design:test', '.'],
  ['openspec:validate', 'npm run openspec:validate', '.'],
  ['tsc shared', 'npx tsc --noEmit', 'product/shared'],
  ['test shared', 'npm test', 'product/shared'],
  ['tsc server', 'npx tsc --noEmit', 'product/server'],
  ['test server', 'npm test', 'product/server'],
  ['tsc app', 'npx tsc --noEmit', 'product/app'],
  ['test app', 'npm test', 'product/app'],
];

const contexto = [
  'CLAUDE.md', 'AGENTS.md', 'OPENCODE.md', '.github/copilot-instructions.md', '.cursor/rules/project-os.mdc',
  '.claude/rules/project-os.md', '.claude/rules/project-os-universal.md', 'docs/residencia/README.md',
  'docs/residencia/ux/08-protocolo-de-diseno.md',
];

console.log('tarea\tsalida\tsegundos\tpruebas');
for (const [nombre, cmd, cwd] of tareas) {
  const t0 = performance.now();
  const r = spawnSync(cmd, { cwd, shell: true, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const s = ((performance.now() - t0) / 1000).toFixed(1);
  const texto = `${r.stdout}\n${r.stderr}`.replace(/\x1b\[[0-9;]*m/g, '');
  const vitest = [...texto.matchAll(/Tests\s+(\d+) passed(?: \((\d+)\))?/g)].map((m) => m[1]);
  const nodeTest = [...texto.matchAll(/^[ℹ#] (?:pass|fail) (\d+)/gm)].map((m) => m[1]);
  console.log(`${nombre}\t${r.status}\t${s}\t${[...vitest, ...nodeTest].join('+') || '-'}`);
}

console.log('\narchivo\tcaracteres\ttokens≈(caracteres/4)');
for (const f of contexto) {
  if (!fs.existsSync(f)) continue;
  const n = fs.readFileSync(f, 'utf8').length;
  console.log(`${f}\t${n}\t${Math.round(n / 4)}`);
}
