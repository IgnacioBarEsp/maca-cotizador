import { execFile } from 'node:child_process';
import { appendFile, cp, mkdir, readdir, readFile, symlink, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { basename, extname, join, resolve, sep } from 'node:path';
import { promisify } from 'node:util';

const app = resolve(import.meta.dirname, '..');
const run = promisify(execFile);

export const ROUTE_FILES = Object.freeze([
  'src',
  'assets',
  'scripts/fixtures',
  'public',
  'index.ts',
  'package.json',
  'app.json',
  'metro.config.js',
  'tsconfig.json',
  'scripts/metro-cache-version.cjs',
  'scripts/entry-art-117.cjs',
]);

export function routeEnvironment(env) {
  const next = { ...env };
  for (const key of Object.keys(next)) {
    const upper = key.toUpperCase();
    if (
      [
        'MACA_ENTRY_ART_DIR',
        'EXPO_PUBLIC_WELCOME_WORKSHOP',
        'EXPO_NO_TELEMETRY',
        'EXPO_NO_DOTENV',
        'EXPO_PUBLIC_ENTRY_WORKSHOP',
        'EXPO_PUBLIC_GUEST_WORKSHOP',
        'EXPO_PUBLIC_WORKSHOP_ID',
        'WORKSHOP_ID',
        'WORKSHOP_PACKAGE',
        'APP_VARIANT',
      ].includes(upper)
    ) {
      delete next[key];
    }
  }
  next.EXPO_NO_TELEMETRY = '1';
  next.EXPO_NO_DOTENV = '1';
  return next;
}

export async function buildRouteFixture(folder, { fixture, wrapper, photo, customize }) {
  const project = join(folder, 'product', 'app');
  await mkdir(project, { recursive: true });
  for (const file of ROUTE_FILES) {
    await cp(join(app, file), join(project, file), { recursive: true });
  }
  if (photo) await cp(resolve(photo), join(project, 'public/fixture-bouquet.webp'));
  await cp(resolve(app, '../shared/src'), join(project, '../shared/src'), { recursive: true });
  await symlink(join(app, 'node_modules'), join(project, 'node_modules'), 'junction');
  await appendFile(join(project, 'src/shell/Root.tsx'), '\nexport { Gate };\n');
  await customize?.(project);
  await writeFile(join(project, 'App.tsx'), [
    "import { Gate } from './src/shell/Root';",
    "import { " + wrapper + " } from './scripts/fixtures/" + fixture + "';",
    'export default function App() { return <' + wrapper + ' Gate={Gate} />; }',
  ].join('\n'));
  const web = join(folder, 'web');
  await run(process.execPath, [join(project, 'node_modules/expo/bin/cli'), 'export', '--platform', 'web', '--output-dir', web],
    { cwd: project, windowsHide: true, env: routeEnvironment(process.env) });
  return web;
}

export async function serveRouteFixture(web) {
  const fontRoot = join(app, 'node_modules/@expo-google-fonts');
  const fonts = (await readdir(fontRoot, { recursive: true })).filter((file) => file.endsWith('.ttf'));
  const contentType = { '.html': 'text/html', '.js': 'text/javascript', '.ttf': 'font/ttf', '.png': 'image/png', '.webp': 'image/webp' };
  const server = createServer(async (request, response) => {
    const url = new URL(request.url, 'http://127.0.0.1');
    const file = resolve(web, '.' + decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname));
    if (!file.startsWith(web + sep)) { response.writeHead(404).end(); return; }
    const kind = extname(file);
    let body = await readFile(file).catch(() => null);
    if (!body && kind === '.ttf') {
      const name = basename(file).replace(/\.[a-f0-9]{32}\.ttf$/, '.ttf');
      const local = fonts.find((candidate) => basename(candidate) === name);
      if (local) body = await readFile(join(fontRoot, local));
    }
    if (!body) { response.writeHead(404).end(); return; }
    response.writeHead(200, { 'content-type': contentType[kind] ?? 'application/octet-stream' }).end(body);
  });
  await new Promise((ready) => server.listen(0, '127.0.0.1', ready));
  return server;
}

/**
 * #137 (P-32): a fresh browser without an account opens on the welcome. This taps «Usar sin cuenta, solo en este
 * teléfono» when it shows and goes on otherwise: a browser that already left it, the secret key (P-30) or the tabs.
 */
export async function skipWelcome(page, timeout = 30_000) {
  const welcome = page.getByRole('button', { name: 'Usar sin cuenta, solo en este teléfono', exact: true });
  const tab = page.getByRole('tab').first();
  const key = page.getByRole('textbox', { name: 'Tu clave secreta' });
  await welcome.or(tab).or(key).first().waitFor({ timeout }).catch(() => undefined);
  if (await welcome.isVisible()) await welcome.click();
}
