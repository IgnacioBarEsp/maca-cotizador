import { env } from 'cloudflare:test';
import { beforeEach, describe, expect, it } from 'vitest';

// Spike question 1: can one D1 batch apply an op atomically without interactive transactions?
const guard = () => env.DB.prepare('INSERT INTO abort_guard (must_not_be_null) SELECT NULL WHERE changes() = 0');
const log = (id: string) =>
  env.DB.prepare("INSERT INTO change_log (entity, entity_id, kind, actor, at) VALUES ('material', ?, 'update', 'D0', '2026-10-01T00:00:00Z')").bind(id);
const applied = (opId: string, id: string) =>
  env.DB.prepare("INSERT INTO applied_ops (op_id, device_id, entity, entity_id, applied_at) VALUES (?, 'dev', 'material', ?, '2026-10-01T00:00:00Z')").bind(opId, id);

async function count(table: string, where = '1 = 1', ...values: unknown[]): Promise<number> {
  const row = await env.DB.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE ${where}`).bind(...values).first<{ n: number }>();
  return row?.n ?? 0;
}

describe('atomicidad de D1 batch()', () => {
  let id: string;

  beforeEach(async () => {
    id = `mat-${crypto.randomUUID()}`;
    await env.DB.batch([
      log(id),
      env.DB.prepare(
        "INSERT INTO records (entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields) VALUES ('material', ?, 1, NULL, 'D0', last_insert_rowid(), last_insert_rowid(), NULL, '{}')",
      ).bind(id),
    ]);
  });

  it('asigna seq con last_insert_rowid() del change_log dentro del mismo lote', async () => {
    const row = await env.DB.prepare("SELECT seq, created_seq FROM records WHERE entity = 'material' AND id = ?").bind(id).first<{ seq: number; created_seq: number }>();
    const last = await env.DB.prepare('SELECT MAX(seq) AS seq FROM change_log WHERE entity_id = ?').bind(id).first<{ seq: number }>();
    expect(row?.seq).toBe(last?.seq);
    expect(row?.created_seq).toBe(last?.seq);
  });

  it('un UPDATE condicional exitoso no activa la guarda', async () => {
    const opId = crypto.randomUUID();
    await env.DB.batch([
      applied(opId, id),
      env.DB.prepare("UPDATE records SET fields = '{\"name\":\"ok\"}', revision = revision + 1 WHERE entity = 'material' AND id = ? AND revision = 1").bind(id),
      guard(),
      log(id),
      env.DB.prepare("UPDATE records SET seq = last_insert_rowid() WHERE entity = 'material' AND id = ?").bind(id),
    ]);
    expect(await count('applied_ops', 'op_id = ?', opId)).toBe(1);
    const row = await env.DB.prepare("SELECT revision, fields FROM records WHERE entity = 'material' AND id = ?").bind(id).first<{ revision: number; fields: string }>();
    expect(row).toEqual({ revision: 2, fields: '{"name":"ok"}' });
  });

  it('un conflicto (UPDATE sin filas) deshace applied_ops y change_log del lote', async () => {
    const opId = crypto.randomUUID();
    const logsBefore = await count('change_log', 'entity_id = ?', id);
    await expect(
      env.DB.batch([
        applied(opId, id),
        env.DB.prepare("UPDATE records SET revision = revision + 1 WHERE entity = 'material' AND id = ? AND revision = 999").bind(id),
        guard(),
        log(id),
      ]),
    ).rejects.toThrow();
    expect(await count('applied_ops', 'op_id = ?', opId)).toBe(0);
    expect(await count('change_log', 'entity_id = ?', id)).toBe(logsBefore);
    expect(await count('abort_guard')).toBe(0);
  });

  it('una operación duplicada aborta el lote completo sin cambiar el registro', async () => {
    const opId = crypto.randomUUID();
    await env.DB.batch([applied(opId, id)]);
    await expect(
      env.DB.batch([
        applied(opId, id),
        env.DB.prepare('UPDATE records SET revision = revision + 1 WHERE entity = ? AND id = ?').bind('material', id),
        log(id),
      ]),
    ).rejects.toThrow();
    const row = await env.DB.prepare("SELECT revision FROM records WHERE entity = 'material' AND id = ?").bind(id).first<{ revision: number }>();
    expect(row?.revision).toBe(1);
  });
});
