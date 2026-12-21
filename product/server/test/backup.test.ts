import { env } from 'cloudflare:test';
import type { WorkflowStep } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import {
  BACKUP_TABLES,
  ERASURE_PREFIX,
  STATUS_KEY,
  decodePayload,
  decryptChunk,
  importPrivateKey,
  manifestKey,
  parseManifest,
  restoreStatements,
  sha256Hex,
  timeTravelStatements,
  type BackupManifest,
  type ChunkPayload,
  type ErasureEntry,
} from '../src/backup-format';
import { runBackup, startDailyBackup } from '../src/backup';
import { applySeed } from '../src/catalog-seed';
import { planSeed } from '../src/seed-plan';
import { clientFields, materialFields, newClient, serverRecord } from './helpers';
import { pairedFields117, readPaired117 } from '../../shared/src/domain/paired-quote117';
import type { Pair117, Part117 } from '../../shared/src/domain/quote-options117';
import { QueryBudget } from '../src/db-budget';
import { push } from '../src/sync';
import { deviceOf } from './helpers';

// Runs each step directly, as the Workflow would, without its persistence.
const step = { do: async (_name: string, callback: () => Promise<unknown>) => callback() } as unknown as WorkflowStep;

const CLIENT_NAME = 'Clienta Respaldo Ficticia';
const CLIENT_PHONE = '+525550000101';

async function readBackup(id: string, privateJwk = env.TEST_BACKUP_PRIVATE_JWK): Promise<{ manifest: BackupManifest; payloads: ChunkPayload[] }> {
  const text = await env.KV.get(manifestKey(id));
  if (!text) throw new Error('sin_manifiesto');
  const manifest = parseManifest(text);
  const key = await importPrivateKey(privateJwk);
  const payloads: ChunkPayload[] = [];
  for (const table of manifest.tables) {
    for (const chunk of table.chunks) {
      const envelope = new Uint8Array((await env.KV.get(chunk.key, 'arrayBuffer')) ?? new ArrayBuffer(0));
      if ((await sha256Hex(envelope)) !== chunk.sha256) throw new Error('huella_distinta');
      payloads.push(decodePayload(await decryptChunk(key, chunk.key, envelope)));
    }
  }
  return { manifest, payloads };
}

async function readErasures(): Promise<ErasureEntry[]> {
  const { keys } = await env.KV.list({ prefix: ERASURE_PREFIX });
  return Promise.all(keys.map(async ({ name }) => JSON.parse((await env.KV.get(name)) ?? '{}') as ErasureEntry));
}

async function allValues(prefix: string): Promise<string> {
  const { keys } = await env.KV.list({ prefix });
  const values = await Promise.all(keys.map(async ({ name }) => new TextDecoder('latin1').decode((await env.KV.get(name, 'arrayBuffer')) ?? new ArrayBuffer(0))));
  return values.join('\n');
}

async function runSql(statements: string[]): Promise<void> {
  await env.DB.batch(statements.map((sql) => env.DB.prepare(sql)));
}

async function count(table: string): Promise<number> {
  return (await env.DB.prepare(`SELECT COUNT(*) AS n FROM ${table}`).first<{ n: number }>())?.n ?? 0;
}

async function receivedOf(entity: string, id: string): Promise<string | null | undefined> {
  return (await env.DB.prepare('SELECT received FROM records WHERE entity = ? AND id = ?').bind(entity, id).first<{ received: string | null }>())?.received;
}

describe('respaldo cifrado y ensayo de restauración (#64)', () => {
  it('proyección emparejada privada sobrevive respaldo diario y mensual (#117)', async () => {
    const client = await newClient();
    const proposal = 'p117';
    const photoKey = '0123456789abcdef0123456789abcdef';
    const scope = { workshop: 'w', proposal, session: 's', option: 'b', revision: 0 };
    const part = (id: string): Part117 => ({
      id,
      model: null,
      size: null,
      status: 'ready',
      photoKey: id === 'a' ? photoKey : null,
      intent: { kind: 'auto', reason: 'private-marker' },
      description: 'private-marker',
      recipe: {
        scope: { ...scope, option: id },
        rows: [{
          id: 'row',
          line: {
            type: 'material', measure: 'unidad', qty: '2', materialId: 'm', name: 'Rosa', kind: 'flor',
            recipeUnit: 'pieza', packagePriceCents: 200, unitsPerPackage: 1, applyFactor: true,
            seasonApplied: false, note: 'private-marker',
          },
        }],
      },
    });
    const pair: Pair117 = {
      scope,
      parts: [part('a'), part('b')],
      budget: null,
      factors: [{ id: 'base', label: 'Base', multiplier: '2.6', isBase: true }],
    };
    const fields = pairedFields117(pair, pair.scope, {
      createdBy: deviceOf(client).uid,
      createdAt: new Date().toISOString(),
      entry: 'cero',
      useSeasonPrices: false,
    }, { job: 'job-private-117', channel: 'Mostrador', names: [{ option: 'a', name: 'custom-private-117' }] });
    const op = await client.engine.create('quote', proposal, fields!);
    const result = await push({ ...env, isolatedWorkshop: { id: 'w' } }, deviceOf(client), [op], new QueryBudget());
    expect(result.results[0]?.status).toBe('applied');

    const p510Header = { createdBy: deviceOf(client).uid, createdAt: new Date().toISOString(), entry: 'cero', useSeasonPrices: false } as const;
    const p510Pair: Pair117 = { ...pair, scope: { ...pair.scope, proposal: 'p510' }, parts: pair.parts.map((p) => ({ ...p, recipe: { ...p.recipe, scope: { ...p.recipe.scope, proposal: 'p510' } } })) };
    const p510Op = await client.engine.create('quote', 'p510', pairedFields117(p510Pair, p510Pair.scope, p510Header, { job: 'survivor-510', channel: 'Instagram', names: [{ option: 'b', name: 'kept-510' }] })!);
    const p510Result = await push({ ...env, isolatedWorkshop: { id: 'w' } }, deviceOf(client), [p510Op], new QueryBudget());
    expect(p510Result.results[0]?.status).toBe('applied');
    const p510Update = await client.engine.update('quote', 'p510', { ...pairedFields117({ ...p510Pair, parts: p510Pair.parts.filter((p) => p.id === 'b') }, p510Pair.scope, p510Header, { job: 'survivor-510', channel: 'Instagram', names: [{ option: 'b', name: 'kept-510' }], withdrawn: 'a' })!, imageKeys: '[]', imageNotes: '{}' });
    const p510Reduce = await push({ ...env, isolatedWorkshop: { id: 'w' } }, deviceOf(client), [p510Update], new QueryBudget());
    expect(p510Reduce.results[0]?.status).toBe('applied');

    const pendingMetaKey = 'retencion_imagenes_pendientes';
    const syntheticPending = 'e'.repeat(32) + '.' + 'f'.repeat(32);
    const step = {
      do: async (...args: unknown[]) => {
        if (typeof args[0] === 'string' && args[0].endsWith('meta-0')) {
          await env.DB.prepare('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)')
            .bind(pendingMetaKey, JSON.stringify([syntheticPending]))
            .run();
        }
        const fn = args.find((arg) => typeof arg === 'function');
        return typeof fn === 'function' ? await (fn as () => Promise<unknown>)() : undefined;
      },
    } as unknown as WorkflowStep;
    expect(await runBackup(env, step, '2026-12-07')).toBe('ok');
    const daily = await readBackup('2026-12-07');
    const dailyText = JSON.stringify(daily.payloads);
    expect(dailyText).toContain('private-marker');
    expect(dailyText).toContain('draft117');
    expect(dailyText).toContain(photoKey);
    expect(dailyText).toContain('job-private-117');
    expect(dailyText).toContain('Mostrador');
    expect(dailyText).toContain('custom-private-117');
    expect(dailyText).toContain(syntheticPending);
    const monthly = await readBackup('mensual-2026-12');
    const monthlyText = JSON.stringify(monthly.payloads);
    expect(monthlyText).toContain(proposal);
    expect(monthlyText).not.toContain('private-marker');
    expect(monthlyText).not.toContain('draft117');
    expect(monthlyText).not.toContain('job-private-117');
    expect(monthlyText).not.toContain('survivor-510');
    expect(monthlyText).not.toContain('Mostrador');
    expect(monthlyText).not.toContain('custom-private-117');
    expect(monthlyText).not.toContain(photoKey);
    expect(monthlyText).not.toContain(syntheticPending);
    expect(monthlyText).not.toContain(pendingMetaKey);

    const { manifest, payloads } = daily;
    const newEpoch = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('');
    expect(newEpoch).not.toBe(manifest.epoch);
    const statements = restoreStatements(manifest, payloads, await readErasures(), newEpoch, '2026-12-09T09:00:00.000Z');
    const liveRecords = await count('records');
    await expect(runSql(statements)).rejects.toThrow();
    expect(await count('records')).toBe(liveRecords);
    for (const table of BACKUP_TABLES) await env.DB.prepare(`DELETE FROM ${table}`).run();
    await runSql(statements);
    const restored = readPaired117(
      JSON.parse((await serverRecord('quote', proposal))!.fields),
      { workshop: 'w', proposal, session: 'new-session' },
    );
    expect(restored?.details).toEqual({ job: 'job-private-117', channel: 'Mostrador', names: [{ option: 'a', name: 'custom-private-117' }] });
    expect(restored?.parts.map((p) => p.id)).toEqual(['a', 'b']);
    expect(restored?.parts.map((p) => p.photoKey)).toEqual([photoKey, null]);
    expect(restored?.parts.map((p) => p.intent.reason)).toEqual(['private-marker', 'private-marker']);
    const restored510 = readPaired117(
      JSON.parse((await serverRecord('quote', 'p510'))!.fields),
      { workshop: 'w', proposal: 'p510', session: 'new-session' },
    );
    expect(restored510?.parts.map((p) => p.id)).toEqual(['b']);
    expect(restored510?.parts.map((p) => p.photoKey)).toEqual([null]);
    expect(restored510?.details).toEqual({ job: 'survivor-510', channel: 'Instagram', names: [{ option: 'b', name: 'kept-510' }], withdrawn: 'a' });
    const restored510Raw = JSON.parse((await serverRecord('quote', 'p510'))!.fields);
    expect(restored510Raw.imageKeys).toBe('[]');
    expect(restored510Raw.imageNotes).toBe('{}');
  });
  it('semilla material y modelo sobrevive respaldo y restauración (#177)', async () => {
    const client = await newClient();
    await env.DB.prepare("INSERT OR REPLACE INTO meta(key,value) VALUES('workshop_id','lab-a'),('firebase_project_id',?)").bind(env.FIREBASE_PROJECT_ID).run();
    await env.KV.put('workshop_id','lab-a');
    await env.DB.prepare("INSERT OR REPLACE INTO accounts(uid,role,status) VALUES(?, 'admin', 'activa')").bind(client.link.uid).run();
    const scoped = { ...env, isolatedWorkshop: { id: 'lab-a' } };
    const request = new Request('https://seed.invalid', { headers: { authorization: 'Device ' + client.link.credential } });
    const presentations = JSON.stringify([{ id: 'p1', label: 'Caja', unitsPerPackage: 10, packagePriceCents: 20000, active: true }]);
    const raw = JSON.stringify({
      workshop: 'lab-a',
      version: 'v1',
      rows: [
        {
          source: 'm1',
          entity: 'material',
          fields: {
            name: 'Rosa ficticia',
            kind: 'flor',
            recipeUnit: 'tallo',
            unitsPerPackage: 10,
            packagePriceCents: 10000,
            applyFactor: true,
            active: true,
            synonyms: '[]',
            presentations,
          },
          proofs: { base: 'proof1', p1: 'proof2' },
        },
        {
          source: 'b1',
          entity: 'model',
          fields: { name: 'Ramo ficticio', active: true },
          recipe: [{ source: 'm1', qty: '2', measure: 'unidad', presentationId: 'p1' }],
        },
      ],
    });
    const plan = await planSeed(raw);
    const seeded = await applySeed(scoped, request, raw, plan.approval, client.link.epoch);
    expect(seeded.map((row) => row.status)).toEqual(['created', 'created']);
    const materialId = seeded[0]!.id;
    const modelId = seeded[1]!.id;

    expect(await runBackup(env, step, '2026-12-07')).toBe('ok');
    const { manifest, payloads } = await readBackup('2026-12-07');
    const newEpoch = 'abcdef0123456789abcdef0123456789';
    const statements = restoreStatements(manifest, payloads, await readErasures(), newEpoch, '2026-12-09T09:00:00.000Z');

    const liveRecords = await count('records');
    await expect(runSql(statements)).rejects.toThrow();
    expect(await count('records')).toBe(liveRecords);
    for (const table of BACKUP_TABLES) await env.DB.prepare(`DELETE FROM ${table}`).run();
    await runSql(statements);

    await env.DB.prepare("INSERT OR REPLACE INTO meta(key,value) VALUES('workshop_id','lab-a'),('firebase_project_id',?)").bind(env.FIREBASE_PROJECT_ID).run();
    await env.KV.put('workshop_id','lab-a');
    const restoredClient = await newClient();
    await env.DB.prepare("INSERT OR REPLACE INTO accounts(uid,role,status) VALUES(?, 'admin', 'activa')").bind(restoredClient.link.uid).run();
    const restoredRequest = new Request('https://seed.invalid', { headers: { authorization: 'Device ' + restoredClient.link.credential } });

    const recoveredMaterial = JSON.parse((await serverRecord('material', materialId))!.fields) as Record<string, unknown>;
    expect(recoveredMaterial.seedDigest).toBe(plan.rows[0]!.digest);
    expect(recoveredMaterial.presentations).toBe(presentations);
    expect((JSON.parse(String(recoveredMaterial.presentations)) as { id: string }[])[0]!.id).toBe('p1');
    const recoveredModel = JSON.parse((await serverRecord('model', modelId))!.fields) as Record<string, unknown>;
    const recipe = JSON.parse(String(recoveredModel.recipe)) as { materialId: string; presentationId?: string }[];
    expect(recipe[0]!.materialId).toBe(materialId);
    expect(recipe[0]!.presentationId).toBe('p1');

    const restoredRecords = await count('records');
    await expect(applySeed(scoped, restoredRequest, raw, plan.approval, client.link.epoch)).rejects.toThrow();
    const reapplied = await applySeed(scoped, restoredRequest, raw, plan.approval, newEpoch);
    expect(reapplied.map((row) => row.status)).toEqual(['repeat', 'repeat']);
    expect(await count('records')).toBe(restoredRecords);
  });

  it('restaura una base perdida con dos dispositivos sin revivir borrados ni perder ediciones en silencio', async () => {
    const a = await newClient();
    const b = await newClient();
    const client = `cli-${crypto.randomUUID()}`;
    const kept = `mat-${crypto.randomUUID()}`;
    const edited = `mat-${crypto.randomUUID()}`;
    await a.engine.create('client', client, clientFields(a, { name: CLIENT_NAME, phone: CLIENT_PHONE }));
    const colors = JSON.stringify([{id:'c1',label:'Rojo',hex:'#cc0000',active:true}]); const presentations = JSON.stringify([{id:'p1',label:'Caja',unitsPerPackage:10,active:true,packagePriceCents:10000,colorId:'c1',size:'M'}]); await a.engine.create('material', kept, materialFields({ name: 'Rosa respaldo ficticia', colors, presentations }));
    await b.engine.create('material', edited, materialFields({ name: 'Eucalipto respaldo ficticio', packagePriceCents: 900 }));
    await a.engine.sync();
    await b.engine.sync();
    await a.engine.sync();

    expect(await runBackup(env, step, '2026-12-08')).toBe('ok');
    const status = JSON.parse((await env.KV.get(STATUS_KEY)) ?? '{}') as { estado?: string; id?: string };
    expect(status).toMatchObject({ estado: 'ok', id: '2026-12-08' });

    // Nothing readable in KV: the chunks are encrypted and the manifest holds metadata only.
    const stored = await allValues('respaldo/');
    for (const secret of [CLIENT_NAME, CLIENT_PHONE, 'Rosa respaldo ficticia', 'Eucalipto respaldo ficticio']) {
      expect(stored).not.toContain(secret);
    }

    // After the backup: a erases the client and confirms a new material; b edits and creates without syncing.
    const confirmedAfter = `mat-${crypto.randomUUID()}`;
    const neverConfirmed = `mat-${crypto.randomUUID()}`;
    await a.engine.remove('client', client);
    await a.engine.create('material', confirmedAfter, materialFields({ name: 'Material posterior ficticio' }));
    await a.engine.sync();
    await b.engine.update('material', edited, { packagePriceCents: 1250 });
    await b.engine.create('material', neverConfirmed, materialFields({ name: 'Material sin confirmar ficticio' }));

    const { manifest, payloads } = await readBackup('2026-12-08');
    const erasures = await readErasures();
    expect(erasures.some(({ id }) => id === client)).toBe(true);
    const oldEpoch = manifest.epoch;
    const newEpoch = [...crypto.getRandomValues(new Uint8Array(16))].map((byte) => byte.toString(16).padStart(2, '0')).join('');
    const statements = restoreStatements(manifest, payloads, erasures, newEpoch, '2026-12-09T09:00:00.000Z');

    // The guard refuses a live database and leaves it untouched.
    const liveRecords = await count('records');
    await expect(runSql(statements)).rejects.toThrow();
    expect(await count('records')).toBe(liveRecords);

    // The database is lost; the empty one plays the new database of the runbook.
    for (const table of BACKUP_TABLES) await env.DB.prepare(`DELETE FROM ${table}`).run();
    await runSql(statements);

    const meta = await env.DB.prepare("SELECT key, value FROM meta WHERE key IN ('epoch', 'restored_at_seq')").all<{ key: string; value: string }>();
    const values = Object.fromEntries(meta.results.map(({ key, value }) => [key, value]));
    expect(values.epoch).toBe(newEpoch);
    expect(values.epoch).not.toBe(oldEpoch);
    expect(values.restored_at_seq).toBe(String(manifest.cutSeq));
    // The erasure log applies again: the client stays deleted, without fields.
    const erased = await serverRecord('client', client);
    expect(erased?.deleted_at).not.toBeNull();
    expect(erased?.fields).toBe('{}');
    expect(await receivedOf('client', client)).toBeNull();
    // #268: the restore keeps a tracking mark, so what the backup brings is read as written before it when it lacks one.
    expect(await env.DB.prepare("SELECT value FROM meta WHERE key = 'received_since_seq'").first()).not.toBeNull();
    expect(await serverRecord('material', confirmedAfter)).toBeNull();

    const reportA = await a.engine.sync();
    const reportB = await b.engine.sync();
    expect(reportA.epochChanged).toBe(true);
    expect(reportB.epochChanged).toBe(true);
    await a.engine.sync();
    await b.engine.sync();

    // What a confirmed after the cut is kept on the device as recovered, never silently lost.
    const recoveredA = JSON.parse((await a.store.getMeta('recovered')) ?? '[]') as Array<{ id: string }>;
    expect(recoveredA.map(({ id }) => id)).toContain(confirmedAfter);
    expect(JSON.stringify(recoveredA)).not.toContain(CLIENT_NAME);
    // b's pending edit and its never confirmed record reach the restored server.
    expect(JSON.parse((await serverRecord('material', edited))?.fields ?? '{}')).toMatchObject({ packagePriceCents: 1250 });
    expect(await serverRecord('material', neverConfirmed)).not.toBeNull();
    expect(await serverRecord('material', kept)).not.toBeNull(); expect(JSON.parse((await serverRecord('material', kept))?.fields ?? '{}')).toMatchObject({colors,presentations});
    // b had the client from before the backup: it comes back deleted, with no personal data.
    const clientOnB = (await b.store.listRecords()).find(({ entity, id }) => entity === 'client' && id === client);
    expect(clientOnB?.deleted).toBe(true);
    expect(JSON.stringify(clientOnB?.fields ?? {})).not.toContain(CLIENT_NAME);
  });

  it('tras un Time Travel de D1 vuelve a borrar a la clienta y cambia la época', async () => {
    const a = await newClient();
    const client = `cli-${crypto.randomUUID()}`;
    await a.engine.create('client', client, clientFields(a, { name: CLIENT_NAME, phone: CLIENT_PHONE }));
    await a.engine.sync();
    const before = await env.DB.prepare('SELECT revision, seq, fields, received FROM records WHERE entity = ? AND id = ?')
      .bind('client', client)
      .first<{ revision: number; seq: number; fields: string; received: string | null }>();
    expect(before?.received).not.toBeNull();
    const cut = (await env.DB.prepare('SELECT MAX(seq) AS cut FROM change_log').first<{ cut: number }>())?.cut ?? 0;
    await a.engine.remove('client', client);
    await a.engine.sync();

    // Time Travel goes back in place: the row as it was and no change_log after the cut, with the same epoch.
    await env.DB.batch([
      env.DB.prepare('UPDATE records SET deleted_at = NULL, fields = ?, received = ?, revision = ?, seq = ? WHERE entity = ? AND id = ?')
        .bind(before?.fields, before?.received, before?.revision, before?.seq, 'client', client),
      env.DB.prepare('DELETE FROM change_log WHERE seq > ?').bind(cut),
    ]);
    const newEpoch = 'b'.repeat(32);
    await runSql(timeTravelStatements(await readErasures(), newEpoch, '2026-12-13T10:00:00.000Z'));

    expect((await serverRecord('client', client))?.deleted_at).not.toBeNull();
    // #268: the erasure also drops the arrival instants of the deleted client.
    expect(await receivedOf('client', client)).toBeNull();
    const meta = await env.DB.prepare("SELECT key, value FROM meta WHERE key IN ('epoch', 'restored_at_seq')").all<{ key: string; value: string }>();
    expect(Object.fromEntries(meta.results.map(({ key, value }) => [key, value]))).toEqual({ epoch: newEpoch, restored_at_seq: String(cut) });
    expect((await a.engine.sync()).epochChanged).toBe(true);
    await a.engine.sync();
    expect((await a.store.getRecord('client', client))?.deleted).toBe(true);
    expect(JSON.stringify(await a.store.getMeta('recovered'))).not.toContain(CLIENT_NAME);
  });

  it('el cron arranca una sola instancia del Workflow por día y la copia queda completa', async () => {
    await (await newClient()).engine.create('material', `mat-${crypto.randomUUID()}`, materialFields());
    const scheduled = Date.parse('2026-12-14T09:00:00.000Z');
    await startDailyBackup(env, scheduled);
    // A second start the same day is refused by the instance id and does not throw.
    await startDailyBackup(env, scheduled);
    const instance = await env.BACKUP_WORKFLOW.get('respaldo-2026-12-14');
    let state = await instance.status();
    for (let tries = 0; tries < 100 && !['complete', 'errored', 'terminated'].includes(state.status); tries += 1) {
      await new Promise((resolve) => setTimeout(resolve, 100));
      state = await instance.status();
    }
    expect(state.status).toBe('complete');
    expect(state.output).toBe('ok');
    const { manifest } = await readBackup('2026-12-14');
    expect(manifest.tables.find(({ name }) => name === 'records')?.rows).toBeGreaterThan(0);
  });

  it('una migración aplicada a mitad de la copia la deja sin manifiesto y nunca en ok (CX-65R4)', async () => {
    await (await newClient()).engine.create('material', `mat-${crypto.randomUUID()}`, materialFields());
    const before = await env.KV.get(STATUS_KEY);
    const fake = '9999_migracion_ficticia.sql';
    // Como si un despliegue migrara D1 mientras el cron copia: entre la primera página de records y el final.
    const migrating = {
      do: async (name: string, callback: () => Promise<unknown>) => {
        const result = await callback();
        if (name === 'records-0') await env.DB.prepare('INSERT INTO d1_migrations (name) VALUES (?)').bind(fake).run();
        return result;
      },
    } as unknown as WorkflowStep;
    try {
      await expect(runBackup(env, migrating, '2026-12-09')).rejects.toThrow(/esquema_cambio_durante_la_copia/);
      expect(await env.KV.get(manifestKey('2026-12-09'))).toBeNull();
      expect(await env.KV.get(STATUS_KEY)).toBe(before);
      // Sin migración de por medio, la misma copia sí termina.
      expect(await runBackup(env, step, '2026-12-08')).toBe('ok');
      expect(await env.KV.get(manifestKey('2026-12-08'))).not.toBeNull();
    } finally {
      await env.DB.prepare('DELETE FROM d1_migrations WHERE name = ?').bind(fake).run();
    }
  });

  it('sin llave pública no escribe trozos y deja el estado sin_llave', async () => {
    for (const key of [undefined, env.TEST_BACKUP_PRIVATE_JWK, '{"kty":"RSA","n":"corta","e":"AQAB"}']) {
      expect(await runBackup({ ...env, BACKUP_PUBLIC_JWK: key }, step, '2026-12-10')).toBe('sin_llave');
      expect((await env.KV.list({ prefix: 'respaldo/2026-12-10/' })).keys).toHaveLength(0);
      expect(JSON.parse((await env.KV.get(STATUS_KEY)) ?? '{}')).toMatchObject({ estado: 'sin_llave' });
    }
  });

  it('rechaza otra llave privada y un trozo alterado', async () => {
    await (await newClient()).engine.create('material', `mat-${crypto.randomUUID()}`, materialFields());
    expect(await runBackup(env, step, '2026-12-11')).toBe('ok');
    const manifest = parseManifest((await env.KV.get(manifestKey('2026-12-11'))) ?? '');
    const chunk = manifest.tables.find(({ name }) => name === 'meta')?.chunks[0];
    if (!chunk) throw new Error('sin_trozo');
    const envelope = new Uint8Array((await env.KV.get(chunk.key, 'arrayBuffer')) ?? new ArrayBuffer(0));

    const other = (await crypto.subtle.generateKey(
      { name: 'RSA-OAEP', modulusLength: 3072, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
      true,
      ['wrapKey', 'unwrapKey'],
    )) as CryptoKeyPair;
    const otherJwk = JSON.stringify(await crypto.subtle.exportKey('jwk', other.privateKey));
    await expect(decryptChunk(await importPrivateKey(otherJwk), chunk.key, envelope)).rejects.toThrow('trozo_invalido');

    const key = await importPrivateKey(env.TEST_BACKUP_PRIVATE_JWK);
    const altered = envelope.slice();
    altered[altered.length - 1] = (altered[altered.length - 1] ?? 0) ^ 1;
    await expect(decryptChunk(key, chunk.key, altered)).rejects.toThrow('trozo_invalido');
    // A chunk moved to another key of the backup does not open either.
    await expect(decryptChunk(key, `${chunk.key}x`, envelope)).rejects.toThrow('trozo_invalido');

    // The rows of each table must match the manifest.
    const { payloads } = await readBackup('2026-12-11');
    expect(() => restoreStatements(manifest, payloads.slice(1), [], 'a'.repeat(32), '2026-12-11T00:00:00Z')).toThrow(/filas_distintas/);
  });

  it('respaldo diario conserva bio/foto recuperables y solo el mensual omite esas columnas (#562)', async () => {
    const uid = `uid-${crypto.randomUUID()}`;
    const bio = 'Bio privada ficticia de respaldo';
    const photo = 'data:image/jpeg;base64,Zm90b19maWN0aWNpYQ==';
    await env.DB.prepare(
      `INSERT INTO accounts (uid, email, name, email_verified, role, status, permissions, bio, photo)
       VALUES (?, ?, 'Colaboradora Respaldo Ficticia', 1, 'colaboradora', 'activa', '["catalogo"]', ?, ?)`,
    ).bind(uid, `${uid}@ejemplo.test`, bio, photo).run();

    // New month: this first daily backup also publishes its monthly snapshot after the profile was seeded.
    expect(await runBackup(env, step, '2027-01-18')).toBe('ok');
    const daily = await readBackup('2027-01-18');
    const monthly = await readBackup('mensual-2027-01');
    const accountsOf = (payloads: ChunkPayload[]) => payloads
      .filter((payload) => (payload as { table?: string }).table === 'accounts')
      .flatMap((payload) => (payload as { rows: Record<string, unknown>[] }).rows);

    const dailyText = JSON.stringify(daily.payloads);
    expect(dailyText).toContain(bio);
    expect(dailyText).toContain(photo);
    expect(accountsOf(daily.payloads).find((row) => row.uid === uid)).toMatchObject({
      name: 'Colaboradora Respaldo Ficticia',
      email: `${uid}@ejemplo.test`,
      bio,
      photo,
      role: 'colaboradora',
      permissions: '["catalogo"]',
    });

    const monthlyText = JSON.stringify(monthly.payloads);
    expect(monthlyText).not.toContain(bio);
    expect(monthlyText).not.toContain(photo);
    const monthlyAccount = accountsOf(monthly.payloads).find((row) => row.uid === uid);
    expect(monthlyAccount).toBeDefined();
    expect(monthlyAccount).not.toHaveProperty('bio');
    expect(monthlyAccount).not.toHaveProperty('photo');
    expect(monthlyAccount).toMatchObject({
      name: null,
      email: null,
      role: 'colaboradora',
      permissions: '["catalogo"]',
    });

    // The daily encrypted copy recovers bio/photo through the existing restore mechanism.
    const statements = restoreStatements(
      daily.manifest,
      daily.payloads,
      await readErasures(),
      'c'.repeat(32),
      '2027-01-19T09:00:00.000Z',
    );
    for (const table of BACKUP_TABLES) await env.DB.prepare(`DELETE FROM ${table}`).run();
    await runSql(statements);
    expect(await env.DB.prepare('SELECT name, email, bio, photo, role, permissions FROM accounts WHERE uid = ?')
      .bind(uid).first()).toEqual({
      name: 'Colaboradora Respaldo Ficticia',
      email: `${uid}@ejemplo.test`,
      bio,
      photo,
      role: 'colaboradora',
      permissions: '["catalogo"]',
    });
  });

  it('conserva las 30 copias completas más recientes y borra las incompletas viejas', async () => {
    const fakeIds = Array.from({ length: 31 }, (_, index) => `2025-10-${String(index + 1).padStart(2, '0')}`);
    for (const id of fakeIds) {
      await env.KV.put(manifestKey(id), '{}');
      await env.KV.put(`respaldo/${id}/meta/0000`, 'x');
    }
    await env.KV.put('respaldo/2025-09-01/meta/0000', 'x');

    expect(await runBackup(env, step, '2026-12-12')).toBe('ok');
    const remaining = new Set((await env.KV.list({ prefix: 'respaldo/2025-' })).keys.map(({ name }) => name));
    // Together with every backup newer than these, only the most recent complete ones stay.
    const { keys } = await env.KV.list({ prefix: 'respaldo/' });
    // Monthly backups (#97) are kept apart and do not count among the 30 daily ones.
    const complete = new Set(keys.filter(({ name }) => name.endsWith('/manifiesto')).map(({ name }) => name.split('/')[1])
      .filter((id) => !id?.startsWith('mensual-')));
    expect(complete.size).toBe(30);
    expect(complete.has('2026-12-12')).toBe(true);
    expect(remaining.has('respaldo/2025-09-01/meta/0000')).toBe(false);
    expect(remaining.has(manifestKey('2025-10-01'))).toBe(false);
    expect(remaining.has(manifestKey('2025-10-31'))).toBe(true);
  });

  it('el respaldo diario restaura retrato e Instagram exactos y el mensual los omite (#636)', async () => {
    const user = await newClient();
    const clientId = `cli-${crypto.randomUUID()}`;
    const handle = 'clienta.ficticia_117';
    const portrait = (() => {
      const bytes = new Uint8Array([0xff, 0xd8, 0xff, 0x00, 0xff, 0xd9]);
      return `data:image/jpeg;base64,${btoa(String.fromCharCode(...bytes))}`;
    })();
    const fields = clientFields(user, {
      name: 'Clienta Retrato Respaldo Ficticia',
      phone: '+525550000636',
      notes: 'Nota privada ficticia',
      portrait117: portrait,
      instagramHandle117: handle,
    });
    const operation = {
      opId: crypto.randomUUID(),
      deviceId: user.link.deviceId,
      entity: 'client' as const,
      entityId: clientId,
      kind: 'create' as const,
      fields,
      protocolVersion: 6,
    };
    expect((await push(
      { ...env, CLIENT_PROFILE_EXTENSIONS117_ENABLED: 'true' },
      deviceOf(user),
      [operation],
      new QueryBudget(),
    )).results[0]?.status).toBe('applied');
    const storedFields = JSON.parse((await serverRecord('client', clientId))!.fields) as Record<string, unknown>;

    const memberId = `cli-${crypto.randomUUID()}`;
    const groupId = `grp-${crypto.randomUUID()}`;
    const groupRevision = 4;
    const opId = `op-${crypto.randomUUID()}`;
    const opRevision = 2;
    const groupRowId = `cp117:group:${groupId}`;
    const opRowId = `cp117:op:${opId}`;
    const reservedGroup = {
      kind: 'client-profile-group' as const,
      groupId,
      workshop: 'taller-respaldo-629',
      primaryId: clientId,
      memberIds: [clientId, memberId],
      active: true,
      separationReason: null,
      createdAt: '2027-04-18T08:00:00.000Z',
      createdBy: user.link.uid,
      updatedAt: '2027-04-18T08:00:00.000Z',
      updatedBy: user.link.uid,
    };
    const reservedOp = {
      kind: 'client-profile-op' as const,
      opId,
      workshop: 'taller-respaldo-629',
      epoch: 'f'.repeat(32),
      action: 'join' as const,
      identity: 'a'.repeat(64),
      deviceId: user.link.deviceId,
      actor: String(user.link.deviceCode),
      at: '2027-04-18T08:00:00.000Z',
      summary: {
        groupId,
        groupRevision,
        primaryId: clientId,
        memberIds: [clientId, memberId],
        pair: null,
        separationReason: null,
      },
      after: [{ id: groupRowId, revision: groupRevision, fields: reservedGroup }],
      beforeCount: 1,
      reversal: null,
    };
    const putReserved = async (id: string, revision: number, fields: Record<string, unknown>) => {
      await env.DB.prepare(
        `INSERT INTO records (entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields)
         VALUES ('reserved', ?, ?, ?, 'fixture', (SELECT COALESCE(MAX(seq), 0) + 1 FROM records),
                 (SELECT COALESCE(MAX(seq), 0) + 1 FROM records), NULL, ?)`,
      ).bind(id, revision, opId, JSON.stringify(fields)).run();
    };
    await putReserved(groupRowId, groupRevision, reservedGroup);
    await putReserved(opRowId, opRevision, reservedOp);

    expect(await runBackup(env, step, '2027-04-18')).toBe('ok');
    const daily = await readBackup('2027-04-18');
    const monthly = await readBackup('mensual-2027-04');
    const rowsOf = (payloads: ChunkPayload[], table: string) => payloads
      .filter((payload) => (payload as { table?: string }).table === table)
      .flatMap((payload) => (payload as { rows: Record<string, unknown>[] }).rows);

    expect(JSON.stringify(daily.payloads)).toContain(portrait);
    expect(JSON.stringify(daily.payloads)).toContain(handle);
    expect(JSON.parse(String(rowsOf(daily.payloads, 'records').find((row) => row.entity === 'client' && row.id === clientId)?.fields)))
      .toEqual(storedFields);
    const dailyReserved = rowsOf(daily.payloads, 'records').filter((row) => row.entity === 'reserved' && (row.id === groupRowId || row.id === opRowId));
    expect(dailyReserved).toHaveLength(2);
    const dailyGroup = dailyReserved.find((row) => row.id === groupRowId)!;
    const dailyOp = dailyReserved.find((row) => row.id === opRowId)!;
    expect(dailyGroup.revision).toBe(groupRevision);
    expect(JSON.parse(String(dailyGroup.fields))).toEqual(reservedGroup);
    expect(dailyOp.revision).toBe(opRevision);
    expect(JSON.parse(String(dailyOp.fields))).toEqual(reservedOp);

    const monthlyText = JSON.stringify(monthly.payloads);
    expect(monthlyText).not.toContain(portrait);
    expect(monthlyText).not.toContain(portrait.slice('data:image/jpeg;base64,'.length));
    expect(monthlyText).not.toContain(handle);
    expect(monthlyText).not.toContain('Clienta Retrato Respaldo Ficticia');
    expect(monthlyText).not.toContain('Nota privada ficticia');
    const monthlyFields = JSON.parse(String(
      rowsOf(monthly.payloads, 'records').find((row) => row.entity === 'client' && row.id === clientId)?.fields,
    )) as Record<string, unknown>;
    expect(monthlyFields).not.toHaveProperty('portrait117');
    expect(monthlyFields).not.toHaveProperty('instagramHandle117');
    expect(monthlyFields).not.toHaveProperty('name');
    expect(monthlyFields).not.toHaveProperty('phone');
    expect(monthlyFields).not.toHaveProperty('notes');
    expect(typeof monthlyFields.anonymizedAt).toBe('string');
    const monthlyReserved = rowsOf(monthly.payloads, 'records').filter((row) => row.entity === 'reserved' && (row.id === groupRowId || row.id === opRowId));
    expect(monthlyReserved).toHaveLength(2);
    expect(monthlyText).not.toContain('+525550000636');
    for (const secret of [
      'Clienta Retrato Respaldo Ficticia',
      '+525550000636',
      'Nota privada ficticia',
      portrait,
      portrait.slice('data:image/jpeg;base64,'.length),
      handle,
    ]) {
      expect(JSON.stringify([reservedGroup, reservedOp, monthlyReserved])).not.toContain(secret);
    }

    const statements = restoreStatements(
      daily.manifest,
      daily.payloads,
      await readErasures(),
      'e'.repeat(32),
      '2027-04-19T09:00:00.000Z',
    );
    const sqlOf = (id: string) => statements.find((sql) => sql.startsWith('INSERT INTO records ') && sql.includes(`'${id}'`));
    expect(sqlOf(groupRowId)).toContain(JSON.stringify(reservedGroup));
    expect(sqlOf(opRowId)).toContain(JSON.stringify(reservedOp));
    for (const table of BACKUP_TABLES) await env.DB.prepare(`DELETE FROM ${table}`).run();
    await runSql(statements);
    expect(JSON.parse((await serverRecord('client', clientId))!.fields)).toEqual(storedFields);
    const restoredGroup = await serverRecord('reserved', groupRowId);
    const restoredOp = await serverRecord('reserved', opRowId);
    expect(restoredGroup?.revision).toBe(groupRevision);
    expect(JSON.parse(restoredGroup!.fields)).toEqual(reservedGroup);
    expect(restoredOp?.revision).toBe(opRevision);
    expect(JSON.parse(restoredOp!.fields)).toEqual(reservedOp);
  });
});
