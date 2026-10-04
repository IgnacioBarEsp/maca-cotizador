// Seeds two fictitious test devices into the remote development D1, so the remote checks run
// without passwords. Usage: node test-remote/seed.mjs <directory outside the repository>
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { d1, outsideRepo, query } from './wrangler-remote.mjs';

const TEST_UID = 'uid-prueba-remota';
const dir = outsideRepo(process.argv[2] ?? '');
const now = new Date().toISOString();
const devices = [0, 1].map(() => {
  const id = randomUUID();
  const secret = randomBytes(32).toString('base64url');
  return { id, secret, hash: createHash('sha256').update(secret).digest('hex') };
});

const sqlFile = path.join(dir, 'remote-seed.sql');
fs.writeFileSync(
  sqlFile,
  [
    `INSERT OR IGNORE INTO allowlist (uid) VALUES ('${TEST_UID}');`,
    ...devices.map((d) => `INSERT INTO devices (id, uid, credential_hash, created_at, last_seen) VALUES ('${d.id}', '${TEST_UID}', '${d.hash}', '${now}', '${now}');`),
  ].join('\n'),
);
d1(`--file "${sqlFile}"`);
fs.rmSync(sqlFile);

const codes = query(`SELECT id, code FROM devices WHERE uid = '${TEST_UID}' AND revoked_at IS NULL`);
const [{ value: epoch }] = query("SELECT value FROM meta WHERE key = 'epoch'");
const seeded = devices.map((d) => {
  const row = codes.find((candidate) => candidate.id === d.id);
  if (!row) throw new Error('No se encontró un dispositivo sembrado.');
  return { deviceId: d.id, deviceCode: `D${row.code}`, credential: `${d.id}.${d.secret}` };
});
fs.writeFileSync(path.join(dir, 'remote-devices.json'), JSON.stringify({ uid: TEST_UID, epoch, devices: seeded }, null, 2));
console.log('Se sembraron 2 dispositivos de prueba; sus credenciales quedaron fuera del repositorio.');
