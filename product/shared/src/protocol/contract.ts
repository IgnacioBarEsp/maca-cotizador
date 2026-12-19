import type { LocalRecord, RecordStore } from './store';
import { PROTOCOL_VERSION, type Operation, type RemoteRecord } from './types';

/**
 * Framework-free contract suite. Every RecordStore adapter (memory, IndexedDB, SQLCipher) must pass
 * the same cases; the runner can be Vitest, node:test or the on-device test screen.
 */
export interface ContractCase {
  name: string;
  run(store: RecordStore): Promise<void>;
}

export interface ContractResult {
  name: string;
  ok: boolean;
  error?: string;
}

export async function runContractSuite(createStore: () => Promise<RecordStore>): Promise<ContractResult[]> {
  const results: ContractResult[] = [];
  for (const contractCase of contractCases) {
    const store = await createStore();
    try {
      await contractCase.run(store);
      results.push({ name: contractCase.name, ok: true });
    } catch (error) {
      results.push({ name: contractCase.name, ok: false, error: error instanceof Error ? error.message : String(error) });
    }
  }
  return results;
}

function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function material(id: string, name: string): LocalRecord {
  return { entity: 'material', id, revision: 0, lastOpId: null, updatedBy: 'D1', seq: 0, deleted: false, fields: { name } };
}

function op(opId: string, entityId: string, fields: Record<string, string> = {}): Operation {
  return { opId, deviceId: 'device-a', entity: 'material', entityId, kind: 'update', fields, protocolVersion: PROTOCOL_VERSION };
}

function client(id: string, name: string): LocalRecord {
  return { ...material(id, name), entity: 'client', fields: { name, phone: '555 000 0001' } };
}

function clientOp(opId: string, entityId: string): Operation {
  return { ...op(opId, entityId), entity: 'client' };
}

function remote(id: string, overrides: Partial<RemoteRecord> = {}): RemoteRecord {
  return {
    entity: 'material',
    id,
    revision: 1,
    lastOpId: 'op-x',
    updatedBy: 'D2',
    seq: 7,
    deleted: false,
    fields: { name: 'Remota' },
    ...overrides,
  };
}

export const contractCases: ContractCase[] = [
  {
    name: 'persiste una mutación local junto con su operación',
    async run(store) {
      const localSeq = await store.saveLocalMutation(material('m1', 'Rosa ficticia'), op('op-1', 'm1', { name: 'Rosa ficticia' }));
      const record = await store.getRecord('material', 'm1');
      const pending = await store.listPending();
      check(record?.fields.name === 'Rosa ficticia', 'el registro no se guardó');
      check(pending.length === 1 && pending[0]?.op.opId === 'op-1', 'la operación no quedó en el outbox');
      check(pending[0]?.localSeq === localSeq, 'el orden local no coincide');
    },
  },
  {
    name: 'ordena el outbox por secuencia local y respeta el límite',
    async run(store) {
      for (const id of ['op-a', 'op-b', 'op-c']) await store.saveLocalMutation(material(`m-${id}`, id), op(id, `m-${id}`));
      const pending = await store.listPending();
      check(pending.map((entry) => entry.op.opId).join() === 'op-a,op-b,op-c', 'el outbox no conserva el orden de captura');
      check(pending.every((entry, index) => index === 0 || entry.localSeq > (pending[index - 1]?.localSeq ?? 0)), 'la secuencia local no es creciente');
      check((await store.listPending(2)).length === 2, 'el límite no se respeta');
    },
  },
  {
    name: 'rechaza un id de operación repetido sin cambiar el registro ni los metadatos',
    async run(store) {
      await store.saveLocalMutation(material('m1', 'Antes'), op('op-1', 'm1'), { folioLocalHigh: '1' });
      let rejected = false;
      try {
        await store.saveLocalMutation(material('m1', 'Después'), op('op-1', 'm1'), { folioLocalHigh: '2' });
      } catch {
        rejected = true;
      }
      check(rejected, 'aceptó una operación repetida');
      check((await store.getRecord('material', 'm1'))?.fields.name === 'Antes', 'la escritura fallida cambió el registro');
      check((await store.getMeta('folioLocalHigh')) === '1', 'la escritura fallida cambió los metadatos');
      check((await store.listPending()).length === 1, 'la escritura fallida dejó otra operación');
    },
  },
  {
    name: 'aplica resultados de push de forma atómica',
    async run(store) {
      await store.saveLocalMutation(material('m1', 'Uno'), op('op-1', 'm1'));
      await store.saveLocalMutation(material('m2', 'Dos'), op('op-2', 'm2'));
      await store.saveLocalMutation(material('m3', 'Tres'), op('op-3', 'm3'));
      const pending = await store.listPending();
      const failedEntry = pending.find((entry) => entry.op.opId === 'op-3');
      check(failedEntry, 'falta la operación de prueba');
      await store.applyPushResults({
        removeOpIds: ['op-1', 'op-2'],
        records: [{ ...material('m1', 'Servidor'), revision: 2, seq: 9 }],
        conflicts: [{ opId: 'op-2', op: op('op-2', 'm2'), current: remote('m2') }],
        failed: [{ localSeq: failedEntry.localSeq, op: failedEntry.op, reason: 'invalid', record: null }],
      });
      check((await store.listPending()).length === 0, 'el outbox conserva operaciones resueltas');
      check((await store.getRecord('material', 'm1'))?.seq === 9, 'no guardó el registro del servidor');
      check((await store.listConflicts()).length === 1, 'no guardó el conflicto');
      check((await store.listFailed())[0]?.op.opId === 'op-3', 'no movió la operación fallida a la lista visible');
      await store.clearConflict('op-2');
      await store.discardFailed('op-3', { ...material('m3', 'Tres'), deleted: true, fields: {} });
      check((await store.listConflicts()).length === 0 && (await store.listFailed()).length === 0, 'no limpió conflicto o fallido');
      check((await store.getRecord('material', 'm3'))?.deleted === true, 'descartar no guardó el registro de reemplazo');
    },
  },
  {
    name: 'una confirmación de push inválida no deja escrituras parciales',
    async run(store) {
      await store.saveLocalMutation(material('m1', 'Uno'), op('op-1', 'm1'));
      let rejected = false;
      try {
        // The removal and the record come first; the unknown failed op makes the adapter abort the whole commit.
        await store.applyPushResults({
          removeOpIds: ['op-1'],
          records: [{ ...material('m1', 'Servidor'), revision: 2, seq: 9 }],
          conflicts: [{ opId: 'op-1', op: op('op-1', 'm1'), current: remote('m1') }],
          failed: [{ localSeq: 99, op: op('op-desconocida', 'm9'), reason: 'invalid', record: null }],
        });
      } catch {
        rejected = true;
      }
      check(rejected, 'aceptó una operación fallida que no estaba en el outbox');
      check((await store.listPending()).map((entry) => entry.op.opId).join() === 'op-1', 'el outbox cambió aunque la confirmación falló');
      check((await store.getRecord('material', 'm1'))?.fields.name === 'Uno', 'el registro cambió aunque la confirmación falló');
      check((await store.listConflicts()).length === 0 && (await store.listFailed()).length === 0, 'quedó un conflicto o un fallido parcial');
    },
  },
  {
    name: 'conserva un conflicto sin registro actual (current null)',
    async run(store) {
      const conflict = { opId: 'op-null', op: op('op-null', 'm-null'), current: null };
      await store.applyPullPage([], { cursor: 'null' }, [conflict]);
      const stored = await store.listConflicts();
      check(stored.length === 1 && stored[0]?.opId === 'op-null' && stored[0]?.current === null, 'no conservó current null');
      await store.applyPushResults({
        removeOpIds: [],
        records: [],
        conflicts: [{ opId: 'op-push-null', op: op('op-push-null', 'm-null-2'), current: null }],
        failed: [],
      });
      const pushed = await store.listConflicts();
      check(pushed.some((entry) => entry.opId === 'op-push-null' && entry.current === null), 'no guardó el conflicto de push con current null');
    },
  },
  {
    name: 'una página repetida reemplaza el conflicto por opId',
    async run(store) {
      const conflict = { opId: 'op-1', op: op('op-1', 'm1'), current: remote('m1') };
      await store.applyPullPage([], { cursor: '1' }, [conflict]);
      await store.applyPullPage([], { cursor: '2' }, [{ ...conflict, current: { ...conflict.current!, seq: 2 } }]);
      const result = await store.listConflicts();
      check(result.length === 1 && result[0]?.current?.seq === 2, 'duplicó el opId o conservó una versión anterior');
    },
  },
  {
    name: 'un tombstone purga los conflictos y las operaciones fallidas de ese registro',
    async run(store) {
      await store.saveLocalMutation(client('c1', 'Nombre ficticio'), clientOp('op-1', 'c1'));
      await store.saveLocalMutation(client('c1', 'Otro nombre ficticio'), clientOp('op-2', 'c1'));
      await store.saveLocalMutation(material('m2', 'Ajeno'), op('op-3', 'm2'));
      await store.saveLocalMutation(client('c2', 'Borrable'), clientOp('op-4', 'c2'));
      const second = (await store.listPending()).find((entry) => entry.op.opId === 'op-2');
      check(second, 'falta la operación de prueba');
      await store.applyPushResults({
        removeOpIds: ['op-1', 'op-3', 'op-4'],
        records: [],
        conflicts: [
          { opId: 'op-1', op: clientOp('op-1', 'c1'), current: remote('c1', { entity: 'client', fields: { name: 'Servidor ficticio' } }) },
          { opId: 'op-3', op: op('op-3', 'm2'), current: remote('m2') },
          { opId: 'op-4', op: clientOp('op-4', 'c2'), current: remote('c2', { entity: 'client' }) },
        ],
        failed: [{ localSeq: second.localSeq, op: second.op, reason: 'invalid', record: null }],
      });
      // A deletion that arrives from the server.
      await store.applyPullPage([{ ...client('c1', ''), deleted: true, fields: {}, seq: 20 }], { cursor: '20' });
      // A deletion made on this device.
      await store.saveLocalMutation({ ...client('c2', ''), deleted: true, fields: {} }, { ...clientOp('op-5', 'c2'), kind: 'delete' });
      const conflicts = await store.listConflicts();
      check(conflicts.length === 1 && conflicts[0]?.opId === 'op-3', 'no purgó los conflictos de los registros borrados o purgó uno ajeno');
      check((await store.listFailed()).length === 0, 'no purgó la operación fallida del registro borrado');
      check(!JSON.stringify(await store.listConflicts()).includes('ficticio'), 'quedaron datos personales en los conflictos');

      // A create the server never stored comes back as a conflict plus a local tombstone in the same
      // commit: that conflict must stay visible (review N1).
      await store.saveLocalMutation(client('c3', 'Pedido duplicado'), clientOp('op-6', 'c3'));
      await store.applyPushResults({
        removeOpIds: ['op-6'],
        records: [{ ...client('c3', ''), deleted: true, fields: {} }],
        conflicts: [{ opId: 'op-6', op: clientOp('op-6', 'c3'), current: remote('c9', { entity: 'client' }) }],
        failed: [],
      });
      check((await store.listConflicts()).some((conflict) => conflict.opId === 'op-6'), 'borró el conflicto que trae el mismo commit');
    },
  },
  {
    name: 'un registro anonimizado quita los datos personales de sus conflictos y rechazos, y los deja visibles',
    async run(store) {
      for (const id of ['op-1', 'op-2']) await store.saveLocalMutation(client('c1', 'Nombre ficticio'), { ...clientOp(id, 'c1'), fields: { name: 'Nombre ficticio', channel: 'whatsapp' } });
      await store.saveLocalMutation(client('c2', 'Ajena ficticia'), { ...clientOp('op-3', 'c2'), fields: { name: 'Ajena ficticia' } });
      await store.saveLocalMutation(client('c1', 'Nombre ficticio'), { ...clientOp('op-4', 'c1'), fields: { name: 'Sin enviar' } });
      const pending = await store.listPending();
      const entry = (opId: string) => {
        const found = pending.find((item) => item.op.opId === opId);
        check(found, 'falta la operación de prueba');
        return found;
      };
      const current = remote('c1', { entity: 'client', fields: { name: 'Nombre ficticio', phone: '555 000 0001' } });
      await store.applyPushResults({
        removeOpIds: ['op-1'],
        records: [],
        conflicts: [{ opId: 'op-1', op: entry('op-1').op, current }],
        failed: [{ ...entry('op-2'), reason: 'bad_fields:phone:telefono', record: current }, { ...entry('op-3'), reason: 'bad_fields:phone:telefono', record: null }],
      });
      await store.applyPullPage([{ ...client('c1', ''), seq: 30, fields: { channel: 'whatsapp', anonymizedAt: '2026-12-10T00:00:00.000Z' } }], { cursor: '30' });

      const traces = JSON.stringify([await store.listConflicts(), (await store.listFailed()).filter(({ op: { entityId } }) => entityId === 'c1')]);
      check(!/ficticio|555/.test(traces), 'quedaron datos personales en los conflictos o rechazos');
      check((await store.listConflicts()).map(({ op: { fields } }) => fields.channel).join() === 'whatsapp', 'el conflicto dejó de verse o perdió lo que no es personal');
      const failed = await store.listFailed();
      check(failed.find(({ op: { entityId } }) => entityId === 'c1')?.reason === 'anonymized', 'el rechazo conserva un motivo que ya no se puede corregir');
      check(failed.find(({ op: { entityId } }) => entityId === 'c2')?.op.fields.name === 'Ajena ficticia', 'tocó el rechazo de otra ficha');
      check((await store.listPending()).map(({ op: { fields } }) => fields.name).join() === 'Sin enviar', 'tocó una operación que no se ha enviado');
    },
  },
  {
    name: 'un registro anonimizado que aún no puede reemplazar al local solo limpia su rechazo',
    async run(store) {
      await store.saveLocalMutation(client('c1', 'Nombre ficticio'), { ...clientOp('op-1', 'c1'), fields: { name: 'Nombre ficticio' } });
      await store.saveLocalMutation(client('c1', 'Nombre ficticio'), { ...clientOp('op-2', 'c1'), fields: { name: 'Sin enviar' } });
      const [first] = await store.listPending();
      check(first, 'falta la operación de prueba');
      await store.applyPushResults({ removeOpIds: [], records: [], conflicts: [], failed: [{ ...first, reason: 'bad_fields:name', record: null }] });
      const clean = { ...client('c1', ''), seq: 30, fields: { anonymizedAt: '2026-12-10T00:00:00.000Z' } };
      await store.applyPullPage([], { cursor: '30' }, [], [clean]);
      const [failed] = await store.listFailed();
      check(failed?.reason === 'anonymized' && failed.op.fields.name === undefined && failed.record?.seq === 30, 'el rechazo conserva el dato o no dice que el registro ya se limpió');
      check((await store.getRecord('client', 'c1'))?.fields.name === 'Nombre ficticio', 'reemplazó un registro con cambios sin enviar');
      check((await store.listPending()).map(({ op: { fields } }) => fields.name).join() === 'Sin enviar', 'tocó una operación que no se ha enviado');
    },
  },
  {
    name: 'un push guarda y borra metadatos en la misma transacción',
    async run(store) {
      await store.setMeta({ 'img:a': 'imagen', cursor: '1' });
      let rejected = false;
      try {
        await store.applyPushResults({ removeOpIds: [], records: [], conflicts: [], meta: { 'img:a': null },
          failed: [{ localSeq: 9, op: op('op-desconocida', 'm9'), reason: 'invalid', record: null }] });
      } catch {
        rejected = true;
      }
      check(rejected && (await store.getMeta('img:a')) === 'imagen', 'un push rechazado borró un metadato');
      await store.applyPushResults({ removeOpIds: [], records: [], conflicts: [], failed: [], meta: { 'img:a': null, cursor: '2' } });
      check((await store.getMeta('img:a')) === null && (await store.getMeta('cursor')) === '2', 'el push no aplicó sus metadatos');
    },
  },
  {
    name: 'guarda una página de pull junto con el cursor',
    async run(store) {
      await store.applyPullPage([{ ...material('m1', 'Remota'), seq: 12 }], { cursor: '12' });
      check((await store.getRecord('material', 'm1'))?.seq === 12, 'no guardó el registro');
      check((await store.getMeta('cursor')) === '12', 'no guardó el cursor');
      await store.setMeta({ cursor: null });
      check((await store.getMeta('cursor')) === null, 'no borró el metadato');
    },
  },
  {
    name: 'un tombstone conserva el id y no conserva campos',
    async run(store) {
      await store.applyPullPage([{ ...material('c1', 'Nombre ficticio'), entity: 'client', deleted: true, fields: {} }], {});
      const record = await store.getRecord('client', 'c1');
      check(record?.deleted === true, 'el tombstone no se guardó');
      check(Object.keys(record?.fields ?? { x: 1 }).length === 0, 'el tombstone conserva campos');
    },
  },
  {
    name: 'reemplaza los registros y quita las operaciones indicadas tras un cambio de época',
    async run(store) {
      await store.applyPullPage([material('m1', 'Uno'), material('m2', 'Dos')], {});
      await store.saveLocalMutation(material('m1', 'Uno editado'), op('op-1', 'm1'));
      await store.saveLocalMutation(material('m1', 'Uno otra vez'), op('op-3', 'm1'));
      await store.saveLocalMutation(material('m1', 'Uno, tercera'), op('op-4', 'm1'));
      await store.saveLocalMutation(material('m2', 'Dos editado'), op('op-2', 'm2'));
      const third = (await store.listPending()).find((entry) => entry.op.opId === 'op-3');
      check(third, 'falta la operación de prueba');
      // m1 also has a conflict and a failed op; none of them may survive the epoch change (review N3).
      await store.applyPushResults({
        removeOpIds: ['op-1'],
        records: [],
        conflicts: [{ opId: 'op-1', op: op('op-1', 'm1'), current: remote('m1') }],
        failed: [{ localSeq: third.localSeq, op: third.op, reason: 'invalid', record: null }],
      });
      await store.replaceRecords([material('m2', 'Dos editado')], { epoch: 'e2', cursor: '0' }, ['op-1', 'op-3', 'op-4']);
      check((await store.getRecord('material', 'm1')) === null, 'conservó un registro que debía salir');
      check((await store.getRecord('material', 'm2')) !== null, 'perdió el registro que debía conservar');
      check((await store.listPending()).map((entry) => entry.op.opId).join() === 'op-2', 'no quitó del outbox la operación indicada');
      check((await store.listConflicts()).length === 0, 'conservó el conflicto de un registro perdido');
      check((await store.listFailed()).length === 0, 'conservó la operación fallida de un registro perdido');
      check((await store.getMeta('epoch')) === 'e2', 'no guardó la época');
    },
  },
  {
    name: 'borra todo al revocar el dispositivo',
    async run(store) {
      await store.saveLocalMutation(material('m1', 'Uno'), op('op-1', 'm1'), { cursor: '3' });
      await store.wipe();
      check((await store.listRecords()).length === 0, 'quedaron registros');
      check((await store.listPending()).length === 0, 'quedaron operaciones');
      check((await store.getMeta('cursor')) === null, 'quedaron metadatos');
    },
  },
  {
    name: 'al revocar también borra lo apartado',
    async run(store) {
      await store.setAside('{"parked":[]}');
      await store.wipe();
      check((await store.getAside()) === null, 'quedó lo apartado tras revocar');
    },
  },
  {
    name: 'un cambio de cuenta conserva lo apartado y escribe el dispositivo nuevo en la misma transacción',
    async run(store) {
      await store.saveLocalMutation(material('m1', 'Uno'), op('op-1', 'm1'), { cursor: '3', deviceId: 'viejo' });
      await store.setAside('apartado');
      check((await store.getAside()) === 'apartado', 'no se lee lo apartado');
      await store.wipe({ keepAside: true, meta: { deviceId: 'nuevo' } });
      check((await store.listRecords()).length === 0, 'quedaron registros');
      check((await store.listPending()).length === 0, 'quedaron operaciones');
      check((await store.getMeta('cursor')) === null, 'quedaron metadatos de la cuenta anterior');
      check((await store.getMeta('deviceId')) === 'nuevo', 'no escribió el dispositivo nuevo');
      check((await store.getAside()) === 'apartado', 'perdió lo apartado');
      await store.setAside(null);
      check((await store.getAside()) === null, 'no quitó lo apartado');
    },
  },
];
