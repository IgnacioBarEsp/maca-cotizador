// Tercera revisión de Orquestador sobre nube/65-deploy-prod (f02d288). Cada prueba falla con el código de f02d288.
// Valores ficticios; la red se sustituye con un fetch falso.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { describe, it } from 'node:test';
import * as produccion from './produccion.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const flow = (name) => readFileSync(join(ROOT, '.github', 'workflows', name), 'utf8');
const job = (text, name) => {
  const start = text.search(new RegExp(`^  ${name}:\\s*$`, 'm'));
  assert.ok(start >= 0, `falta el job ${name}`);
  const rest = text.slice(start + 1);
  const next = rest.search(/^ {2}[\w-]+:\s*$/m);
  return next < 0 ? text.slice(start) : text.slice(start, start + 1 + next);
};
const sha256 = (text) => createHash('sha256').update(text).digest('hex');
const capture = () => {
  const lines = [];
  return { lines, print: (line) => lines.push(String(line)), text: () => lines.join('\n') };
};
const response = (status, body) => ({ status, ok: status >= 200 && status < 300, text: async () => (typeof body === 'string' ? body : JSON.stringify(body)) });
const fakeFetch = (answer) => {
  const calls = [];
  const fetch = async (url, init = {}) => {
    calls.push({ url: String(url), headers: { ...(init.headers ?? {}) } });
    return typeof answer === 'function' ? answer(String(url)) : answer;
  };
  return { calls, fetch };
};

const KEY = 'AIzaFicticiaDeProduccion0000000000000000';
const firebaseEnv = (extra = {}) => ({
  PROD_EXPO_PUBLIC_FIREBASE_API_KEY: KEY,
  PROD_FIREBASE_PROJECT_ID: 'maca-produccion-ficticia',
  PROD_EXPO_PUBLIC_API_URL: 'https://maca-prod.maca-ficticia.workers.dev',
  QA_SHA256_EXPO_PUBLIC_FIREBASE_API_KEY: sha256('AIzaFicticiaDeQA'),
  ...extra,
});

describe('llave de Firebase frente a QA y al proyecto del Worker', () => {
  it('huellas-qa del despliegue incluye la llave web de Firebase y la exige', async () => {
    const env = {
      QA_CLOUDFLARE_ACCOUNT_ID: 'a'.repeat(32), QA_WORKER_NAME: 'maca-qa', QA_D1_DATABASE_NAME: 'maca-qa',
      QA_D1_DATABASE_ID: '00000000-0000-4000-8000-000000000000', QA_KV_NAMESPACE_ID: 'b'.repeat(32),
      QA_FIREBASE_PROJECT_ID: 'maca-qa-ficticia', QA_WORKSHOP_ID: 'taller-ficticio-qa', QA_EXPO_PUBLIC_API_URL: 'https://maca-qa.ficticia.workers.dev',
    };
    await assert.rejects(produccion.main(['huellas-qa', '--tipo', 'despliegue'], { env, print: () => {} }), /QA_EXPO_PUBLIC_FIREBASE_API_KEY/);
    const out = capture();
    await produccion.main(['huellas-qa', '--tipo', 'despliegue'], { env: { ...env, QA_EXPO_PUBLIC_FIREBASE_API_KEY: ' AIzaFicticiaDeQA ' }, print: out.print });
    assert.ok(out.lines.includes(`expo_public_firebase_api_key=${sha256('AIzaFicticiaDeQA')}`));
  });

  it('pasa cuando la llave es del proyecto del Worker y distinta de QA, y manda el origen como Referer', async () => {
    const { calls, fetch } = fakeFetch(response(200, { projectId: 'maca-produccion-ficticia', authorizedDomains: [] }));
    const out = capture();
    assert.equal(await produccion.main(['revisar-firebase'], { env: firebaseEnv(), print: out.print, fetch }), 0);
    assert.match(out.text(), /^PASS/m);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, `https://identitytoolkit.googleapis.com/v1/projects?key=${encodeURIComponent(KEY)}`);
    assert.equal(calls[0].headers.Referer, 'https://maca-prod.maca-ficticia.workers.dev/');
    assert.ok(!out.text().includes(KEY));
  });

  it('falla si la llave es de otro proyecto de Firebase', async () => {
    const { fetch } = fakeFetch(response(200, { projectId: 'maca-qa-ficticia' }));
    const out = capture();
    assert.equal(await produccion.main(['revisar-firebase'], { env: firebaseEnv(), print: out.print, fetch }), 1);
    assert.match(out.text(), /otro proyecto de Firebase/);
  });

  it('falla si la llave es la de QA, aunque traiga espacios', async () => {
    const { fetch } = fakeFetch(response(200, { projectId: 'maca-produccion-ficticia' }));
    const out = capture();
    const env = firebaseEnv({ PROD_EXPO_PUBLIC_FIREBASE_API_KEY: ' AIzaFicticiaDeQA\n' });
    assert.equal(await produccion.main(['revisar-firebase'], { env, print: out.print, fetch }), 1);
    assert.match(out.text(), /mismo valor que QA/);
  });

  it('falla sin la huella de QA o sin el proyecto, y no copia la respuesta de Google', async () => {
    const { fetch } = fakeFetch(response(400, { error: { message: 'API_KEY_INVALID texto-de-google' } }));
    let out = capture();
    assert.equal(await produccion.main(['revisar-firebase'], { env: firebaseEnv({ QA_SHA256_EXPO_PUBLIC_FIREBASE_API_KEY: '' }), print: out.print, fetch }), 1);
    assert.match(out.text(), /falta la huella de QA QA_SHA256_EXPO_PUBLIC_FIREBASE_API_KEY/);
    out = capture();
    assert.equal(await produccion.main(['revisar-firebase'], { env: firebaseEnv(), print: out.print, fetch }), 1);
    assert.match(out.text(), /Firebase rechazó la llave/);
    assert.ok(!out.text().includes('texto-de-google'));
    out = capture();
    const empty = fakeFetch(response(200, { authorizedDomains: [] }));
    assert.equal(await produccion.main(['revisar-firebase'], { env: firebaseEnv(), print: out.print, fetch: empty.fetch }), 1);
    assert.match(out.text(), /no dijo a qué proyecto/);
  });
});

const subdomainEnv = (extra = {}) => ({
  CLOUDFLARE_API_TOKEN: 'token-ficticio',
  PROD_CLOUDFLARE_ACCOUNT_ID: 'c'.repeat(32),
  PROD_WORKER_NAME: 'maca-prod',
  PROD_EXPO_PUBLIC_API_URL: 'https://maca-prod.maca-ficticia.workers.dev',
  ...extra,
});

describe('subdominio workers.dev de la cuenta antes de migrar D1', () => {
  it('pasa si el origen es el workers.dev registrado en la cuenta', async () => {
    const { calls, fetch } = fakeFetch(response(200, { success: true, result: { subdomain: 'maca-ficticia' } }));
    const out = capture();
    assert.equal(await produccion.main(['revisar-subdominio'], { env: subdomainEnv(), print: out.print, fetch }), 0);
    assert.match(out.text(), /^PASS/m);
    assert.equal(calls[0].url, `https://api.cloudflare.com/client/v4/accounts/${'c'.repeat(32)}/workers/subdomain`);
    assert.equal(calls[0].headers.Authorization, 'Bearer token-ficticio');
    assert.ok(!out.text().includes('token-ficticio'));
  });

  it('falla si la cuenta tiene otro subdominio', async () => {
    const { fetch } = fakeFetch(response(200, { success: true, result: { subdomain: 'otro' } }));
    const out = capture();
    assert.equal(await produccion.main(['revisar-subdominio'], { env: subdomainEnv(), print: out.print, fetch }), 1);
    assert.match(out.text(), /no es el subdominio workers\.dev de la cuenta/);
  });

  it('falla si la cuenta no tiene subdominio o el token no lo puede leer', async () => {
    const { fetch } = fakeFetch(response(404, { success: false, errors: [{ code: 10007, message: 'texto-de-cloudflare' }] }));
    const out = capture();
    assert.equal(await produccion.main(['revisar-subdominio'], { env: subdomainEnv(), print: out.print, fetch }), 1);
    assert.match(out.text(), /no tiene subdominio workers\.dev registrado/);
    assert.ok(!out.text().includes('texto-de-cloudflare'));
    const missing = capture();
    assert.equal(await produccion.main(['revisar-subdominio'], { env: subdomainEnv({ CLOUDFLARE_API_TOKEN: '' }), print: missing.print, fetch }), 1);
    assert.match(missing.text(), /falta CLOUDFLARE_API_TOKEN/);
  });
});

describe('flujos: cada huella del mismo lugar que la usa', () => {
  it('despliegue: compara la llave de Firebase y revisa el subdominio antes de las migraciones', () => {
    const text = flow('deploy-produccion.yml');
    const qa = job(text, 'qa-huellas');
    assert.match(qa, /environment: qa/);
    assert.match(qa, /QA_EXPO_PUBLIC_FIREBASE_API_KEY: \$\{\{ secrets\.EXPO_PUBLIC_FIREBASE_API_KEY \}\}/);
    assert.match(qa, /firebase_key: \$\{\{ steps\.hash\.outputs\.expo_public_firebase_api_key \}\}/);
    const deploy = job(text, 'deploy');
    const firebase = deploy.indexOf('produccion.mjs revisar-firebase');
    assert.ok(firebase > 0 && firebase < deploy.indexOf('npm run export:web'));
    assert.match(deploy, /QA_SHA256_EXPO_PUBLIC_FIREBASE_API_KEY: \$\{\{ needs\.qa-huellas\.outputs\.firebase_key \}\}/);
    const subdomain = deploy.indexOf('produccion.mjs revisar-subdominio');
    assert.ok(subdomain > 0 && subdomain < deploy.indexOf('produccion revisar-migraciones') && subdomain < deploy.indexOf('d1 migrations apply'));
  });

  it('APK: la URL y la llave de QA salen del repositorio, como en release-apk.yml; la firma, del entorno qa', () => {
    const release = flow('release-apk.yml');
    assert.ok(!/environment:/.test(job(release, 'build')), 'release-apk.yml compila con secretos del repositorio');
    assert.match(job(release, 'sign-and-release'), /environment: qa/);
    const text = flow('apk-produccion.yml');
    const repo = job(text, 'qa-huellas-repositorio');
    assert.ok(!/environment:/.test(repo));
    assert.match(repo, /huellas-qa --tipo apk/);
    const sign = job(text, 'qa-huellas');
    assert.match(sign, /environment: qa/);
    assert.ok(!/huellas-qa --tipo apk/.test(sign));
    assert.match(sign, /huella-firma/);
    const configuration = job(text, 'configuration');
    assert.match(configuration, /needs: \[qa-huellas-repositorio, qa-huellas\]/);
    assert.match(configuration, /needs\.qa-huellas-repositorio\.outputs\.expo_public_firebase_api_key/);
    assert.match(configuration, /produccion\.mjs revisar-firebase/);
    assert.match(configuration, /PROD_FIREBASE_PROJECT_ID: \$\{\{ secrets\.PROD_FIREBASE_PROJECT_ID \}\}/);
  });
});

describe('aviso del respaldo', () => {
  const text = flow('vigilar-respaldo-produccion.yml');

  it('busca el issue por una marca estable, no por el título', () => {
    const aviso = job(text, 'aviso');
    assert.match(aviso, /marker='<!-- maca-aviso-respaldo-produccion -->'/);
    assert.match(aviso, /contains\(\\"\$marker\\"\)/);
    assert.ok(!/\.title == /.test(aviso));
    assert.match(aviso, /body=\$\(printf '%s\\n\\n%s\\n\\n%s\\n\\n%s\\n' \\\n\s+"\$marker"/);
  });

  it('se puede probar antes de encender RESPALDO_TALLER_ACTIVO (D-063), sin leer el taller', () => {
    assert.match(text, /probar_aviso:/);
    assert.match(job(text, 'check'), /if: vars\.RESPALDO_TALLER_ACTIVO == 'true' && !inputs\.probar_aviso/);
    const test = job(text, 'prueba-aviso');
    assert.match(test, /if: inputs\.probar_aviso/);
    assert.ok(!/PRODUCCION_ACTIVA|RESPALDO_TALLER_ACTIVO/.test(test.split('\n').find((line) => line.includes('if:'))));
    assert.ok(!/environment:/.test(test) && !/secrets\./.test(test));
    assert.match(test, /issues: write/);
    assert.match(test, /maca-aviso-respaldo-prueba/);
    assert.match(test, /state=closed/);
  });
});
