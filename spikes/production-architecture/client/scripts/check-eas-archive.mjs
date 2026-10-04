// Checks the folder produced by `eas build:inspect --stage archive` before any EAS build (task 7.1):
// only the spike client and protocol may be uploaded; never secrets, generated output or the repository docs.
// Usage: node scripts/check-eas-archive.mjs <inspect folder outside the repository>
import fs from 'node:fs';
import path from 'node:path';

const repoRoot = path.resolve(import.meta.dirname, '../../../..');
const target = path.resolve(process.argv[2] ?? '');
if (!process.argv[2] || !fs.existsSync(target)) {
  console.error('FALLA: indica la carpeta que generó eas build:inspect.');
  process.exit(1);
}
if (!path.relative(repoRoot, target).startsWith('..')) {
  console.error('FALLA: la carpeta de inspección debe estar fuera del repositorio.');
  process.exit(1);
}

const problems = [];
const list = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir) : []);
const expectOnly = (dir, allowed, required) => {
  const entries = list(path.join(target, dir));
  for (const entry of entries) if (!allowed.includes(entry)) problems.push(`no esperado en ${dir || '<raíz>'}: ${entry}`);
  for (const entry of required) if (!entries.includes(entry)) problems.push(`falta en ${dir || '<raíz>'}: ${entry}`);
};
expectOnly('', ['spikes'], ['spikes']);
expectOnly('spikes', ['production-architecture'], ['production-architecture']);
expectOnly('spikes/production-architecture', ['client', 'protocol'], ['client', 'protocol']);

const forbiddenNames = new Set(['node_modules', 'dist', '.expo', 'android', 'ios', '.wrangler', 'docs', 'server', 'openspec', '.github', 'private']);
const forbiddenFile = /^(\.env|\.dev\.vars)|\.(keystore|jks|p8|p12|mobileprovision)$|^(credentials\.json|google-services\.json|GoogleService-Info\.plist|wrangler\.deploy\.jsonc)$/;
let files = 0;
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const relative = path.relative(target, full).replaceAll('\\', '/');
    if (forbiddenNames.has(entry.name)) problems.push(`prohibido: ${relative}`);
    else if (entry.isDirectory()) walk(full);
    else {
      files += 1;
      if (forbiddenFile.test(entry.name)) problems.push(`prohibido: ${relative}`);
    }
  }
};
walk(target);

for (const required of ['spikes/production-architecture/client/App.tsx', 'spikes/production-architecture/client/app.json', 'spikes/production-architecture/protocol/src/engine.ts']) {
  if (!fs.existsSync(path.join(target, required))) problems.push(`falta: ${required}`);
}

if (problems.length > 0) {
  console.error(`FALLA: el paquete no debe subirse a EAS.\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log(`PASA: el paquete solo contiene el cliente y el protocolo del spike (${files} archivos).`);
