import { describe, expect, it } from 'vitest';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { contractCases } from '../../../shared/src/protocol/contract';
import { clone, fromRemote, type LocalRecord } from '../../../shared/src/protocol/store';
import { PROTOCOL_VERSION, type Operation } from '../../../shared/src/protocol/types';

const record = (id: string, name: string): LocalRecord => ({
  entity: 'client', id, revision: 0, lastOpId: null, updatedBy: 'device-a', seq: 0, deleted: false, fields: { name },
});
const operation = (id: string, entityId = 'c1'): Operation => ({
  opId: id, deviceId: 'device-a', entity: 'client', entityId, kind: 'update', fields: { name: id }, protocolVersion: PROTOCOL_VERSION,
});

describe('contrato directo de MemoryRecordStore', () => {
  for (const test of contractCases) it(test.name, () => test.run(new MemoryRecordStore()));

  it('aísla las escrituras y lecturas de cambios posteriores en los objetos', async () => {
    const store = new MemoryRecordStore();
    const input = record('c1', 'Rosa');
    const op = operation('op-1');
    await store.saveLocalMutation(input, op);
    input.fields.name = 'Cambiada';
    op.fields.name = 'Cambiada';
    const output = (await store.getRecord('client', 'c1'))!;
    output.fields.name = 'Otra';
    const pending = await store.listPending();
    pending[0]!.op.fields.name = 'Otra';
    expect((await store.getRecord('client', 'c1'))?.fields.name).toBe('Rosa');
    expect((await store.listPending())[0]?.op.fields.name).toBe('op-1');
    expect(await store.getRecord('client', 'ausente')).toBeNull();
  });

  it('un reintento duplicado no modifica datos ni consume la siguiente secuencia', async () => {
    const store = new MemoryRecordStore();
    expect(await store.saveLocalMutation(record('c1', 'Antes'), operation('op-1'))).toBe(1);
    await expect(store.saveLocalMutation(record('c1', 'Después'), operation('op-1'), { cursor: 'incorrecto' })).rejects.toThrow('Duplicate operation id');
    expect(await store.saveLocalMutation(record('c2', 'Segunda'), operation('op-2', 'c2'))).toBe(2);
    expect((await store.getRecord('client', 'c1'))?.fields.name).toBe('Antes');
    expect(await store.getMeta('cursor')).toBeNull();
    expect((await store.listPending(1)).map(({ op }) => op.opId)).toEqual(['op-1']);
  });

  it('una entrada corrupta que no se puede clonar no deja una escritura parcial', async () => {
    const store = new MemoryRecordStore();
    await store.saveLocalMutation(record('c1', 'Antes'), operation('op-1'));
    const corrupt = record('c2', 'Inválida');
    const cycle: Record<string, unknown> = {};
    cycle.self = cycle;
    (corrupt as unknown as { fields: unknown }).fields = cycle;
    await expect(store.saveLocalMutation(corrupt, operation('op-2', 'c2'))).rejects.toThrow();
    expect(await store.getRecord('client', 'c2')).toBeNull();
    expect((await store.listPending()).map(({ op }) => op.opId)).toEqual(['op-1']);
  });

  it('separa la cuenta activa de lo apartado al cambiar de cuenta en el mismo teléfono', async () => {
    const store = new MemoryRecordStore();
    await store.saveLocalMutation(record('ana', 'Ana'), operation('op-ana', 'ana'), { uid: 'ana' });
    await store.setAside(JSON.stringify({ uid: 'ana', pending: await store.listPending() }));
    await store.wipe({ keepAside: true, meta: { uid: 'bety' } });
    expect(await store.getRecord('client', 'ana')).toBeNull();
    expect(await store.listPending()).toEqual([]);
    expect(await store.getMeta('uid')).toBe('bety');
    await store.saveLocalMutation(record('bety', 'Bety'), operation('op-bety', 'bety'));
    expect(JSON.parse((await store.getAside())!).pending[0].op.opId).toBe('op-ana');
    expect((await store.listPending()).map(({ op }) => op.opId)).toEqual(['op-bety']);
    await store.wipe();
    expect(await store.getAside()).toBeNull();
    expect(await store.listRecords()).toEqual([]);
  });
});

describe('funciones del contrato store', () => {
  it('el tombstone remoto conserva identidad y elimina campos, incluso si llegan datos', () => {
    const result = fromRemote({ ...record('c1', 'Privado'), revision: 2, seq: 4, deleted: true });
    expect(result).toMatchObject({ id: 'c1', revision: 2, seq: 4, deleted: true, fields: {} });
    expect(result?.fields).toEqual({});
  });

  it('clona estructuras sin compartir referencias y rechaza datos circulares', () => {
    const value = { nested: { name: 'Rosa' } };
    const copy = clone(value);
    copy.nested.name = 'Otra';
    expect(value.nested.name).toBe('Rosa');
    const cycle: Record<string, unknown> = {};
    cycle.self = cycle;
    expect(() => clone(cycle)).toThrow();
  });
});
