// Revokes the seeded test devices and removes the test account from the allowlist.
// Usage: node test-remote/teardown.mjs <directory outside the repository>
import fs from 'node:fs';
import path from 'node:path';
import { outsideRepo, query } from './wrangler-remote.mjs';

const TEST_UID = 'uid-prueba-remota';
const dir = outsideRepo(process.argv[2] ?? '');
query(`UPDATE devices SET revoked_at = '${new Date().toISOString()}' WHERE uid = '${TEST_UID}' AND revoked_at IS NULL`);
query(`DELETE FROM allowlist WHERE uid = '${TEST_UID}'`);
fs.rmSync(path.join(dir, 'remote-devices.json'), { force: true });
const [{ active }] = query(`SELECT COUNT(*) AS active FROM devices WHERE uid = '${TEST_UID}' AND revoked_at IS NULL`);
console.log(`Dispositivos de prueba activos después de la limpieza: ${active}.`);
