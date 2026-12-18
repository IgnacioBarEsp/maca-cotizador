import { describe, expect, it } from 'vitest';
import type { LocalRecord, RecordStore } from '../../../shared/src/protocol/store';
import { IMAGE_MAX_BYTES, base64Bytes, keepImage, newImageKey, pendingImages, readImage, rejectedPhotos, resolveImage, sniffType, uploadQueued, type ImageTransport } from './images';

function metaStore(records: LocalRecord[] = []): RecordStore {
  const meta = new Map<string, string>();
  return {
    getMeta: async (key: string) => meta.get(key) ?? null,
    listRecords: async () => records,
    setMeta: async (entries: Record<string, string | null>) => {
      for (const [key, value] of Object.entries(entries)) {
        if (value === null) meta.delete(key);
        else meta.set(key, value);
      }
    },
  } as unknown as RecordStore;
}

const tiny = { type: 'image/jpeg', base64: btoa('foto ficticia') };

function transport(outcomes: ('ok' | 'retry' | 'rejected' | 'limited')[], remote: Record<string, { type: string; base64: string }> = {}): ImageTransport & { sent: string[] } {
  const sent: string[] = [];
  return {
    sent,
    putImage: async (key) => {
      sent.push(key);
      return outcomes.shift() ?? 'ok';
    },
    getImage: async (key) => remote[key] ?? null,
  };
}

describe('fotos de los ramos en el dispositivo', () => {
  it('la llave tiene 32 caracteres hexadecimales, como la exige el servidor', () => {
    const key = newImageKey((count) => new Uint8Array(count).map((_, index) => index * 17));
    expect(key).toMatch(/^[0-9a-f]{32}$/);
  });

  it('guarda la foto en este dispositivo y la deja en la cola de subida', async () => {
    const store = metaStore();
    await keepImage(store, 'a'.repeat(32), tiny);
    expect(await readImage(store, 'a'.repeat(32))).toEqual(tiny);
    expect(await pendingImages(store)).toBe(1);
    expect(await rejectedPhotos(store)).toEqual(new Set());
  });

  it('rechaza una foto que sigue pesando más de 400 KB', async () => {
    const store = metaStore();
    const big = { type: 'image/jpeg', base64: 'A'.repeat(Math.ceil(((IMAGE_MAX_BYTES + 10) * 4) / 3)) };
    expect(base64Bytes(big.base64)).toBeGreaterThan(IMAGE_MAX_BYTES);
    await expect(keepImage(store, 'b'.repeat(32), big)).rejects.toThrow('400 KB');
    expect(await pendingImages(store)).toBe(0);
  });

  it('sin conexión la foto sigue en la cola; con conexión se sube y sale de la cola', async () => {
    const store = metaStore();
    await keepImage(store, 'c'.repeat(32), tiny);
    expect(await uploadQueued(store, transport(['retry']))).toEqual({ uploaded: 0, rejected: 0 });
    expect(await pendingImages(store)).toBe(1);
    expect(await uploadQueued(store, transport(['ok']))).toEqual({ uploaded: 1, rejected: 0 });
    expect(await pendingImages(store)).toBe(0);
  });

  it('con 429 deja de subir el resto y todas las pendientes siguen en la cola', async () => {
    const store = metaStore();
    for (const letter of ['1', '2', '3']) await keepImage(store, letter.repeat(32), tiny);
    const limited = transport(['ok', 'limited']);
    expect(await uploadQueued(store, limited)).toEqual({ uploaded: 1, rejected: 0 });
    expect(limited.sent).toHaveLength(2);
    expect(await pendingImages(store)).toBe(2);
    expect(await uploadQueued(store, transport([]))).toEqual({ uploaded: 2, rejected: 0 });
    expect(await pendingImages(store)).toBe(0);
  });

  it('una foto que el servidor rechaza sale de la cola pero se queda en el dispositivo', async () => {
    const store = metaStore();
    await keepImage(store, 'd'.repeat(32), tiny);
    expect(await uploadQueued(store, transport(['rejected']))).toEqual({ uploaded: 0, rejected: 1 });
    expect(await pendingImages(store)).toBe(0);
    expect(await readImage(store, 'd'.repeat(32))).toEqual(tiny);
    expect(await rejectedPhotos(store)).toEqual(new Set(['d'.repeat(32)]));
    await keepImage(store, 'e'.repeat(32), tiny);
    await uploadQueued(store, transport(['ok']));
    expect(await rejectedPhotos(store)).toEqual(new Set(['d'.repeat(32)]));
  });

  it('una foto guardada que no es base64 válido sale de la cola sin detener la subida de las demás (revisión 43)', async () => {
    const store = metaStore();
    await keepImage(store, 'e'.repeat(32), { type: 'image/webp', base64: 'UklGR!!' });
    await keepImage(store, 'f'.repeat(32), tiny);
    const sending = transport(['ok']);
    expect(await uploadQueued(store, sending)).toEqual({ uploaded: 1, rejected: 1 });
    expect(sending.sent).toEqual(['f'.repeat(32)]);
    expect(await pendingImages(store)).toBe(0);
  });

  it('el otro dispositivo descarga la foto una vez y la conserva', async () => {
    const key = 'e'.repeat(32);
    const store = metaStore([{ entity: 'model', id: 'ramo', revision: 1, lastOpId: null, updatedBy: null, seq: 1, deleted: false, fields: { photoKey: key } }]);
    expect(await resolveImage(store, key, null)).toBeNull();
    expect(await resolveImage(store, key, transport([], { [key]: tiny }))).toEqual(tiny);
    expect(await resolveImage(store, key, transport([], {}))).toEqual(tiny);
  });

  it('una foto cuyo registro ya se limpió mientras bajaba no se guarda (#222)', async () => {
    const store = metaStore();
    const key = 'd'.repeat(32);
    expect(await resolveImage(store, key, transport([], { [key]: tiny }))).toEqual(tiny);
    expect(await readImage(store, key)).toBeNull();
  });

  it('una foto tomada mientras se suben otras se queda en la cola (revisión M1)', async () => {
    const store = metaStore();
    await keepImage(store, 'f'.repeat(32), tiny);
    const events: string[] = [];
    const slow: ImageTransport = {
      putImage: async () => {
        await keepImage(store, '1'.repeat(32), tiny);
        events.push('put');
        return 'ok';
      },
      getImage: async () => null,
    };
    let serialized = 0;
    expect(await uploadQueued(store, slow, async (work) => {
      serialized++;
      events.push('serialize');
      await work();
    })).toEqual({ uploaded: 1, rejected: 0 });
    expect(serialized).toBe(1);
    expect(events).toEqual(['put', 'serialize']);
    expect(await pendingImages(store)).toBe(1);
  });

  it('no pide al servidor una llave con otro formato', async () => {
    const store = metaStore();
    const asked: string[] = [];
    const spy: ImageTransport = { putImage: async () => 'ok', getImage: async (key) => { asked.push(key); return tiny; } };
    expect(await resolveImage(store, '../setting', spy)).toBeNull();
    expect(asked).toEqual([]);
  });

  it('reconoce el tipo real por los primeros bytes', () => {
    expect(sniffType('/9j/4AAQ')).toBe('image/jpeg');
    expect(sniffType('iVBORw0KGgo')).toBe('image/png');
    expect(sniffType('UklGRiQAAABXRUJQ')).toBe('image/webp');
    expect(sniffType('PHN2Zz4=')).toBeNull();
  });
});
