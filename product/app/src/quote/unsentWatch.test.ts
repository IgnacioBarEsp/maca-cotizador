import { describe, expect, it } from 'vitest';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import type { LocalRecord } from '../../../shared/src/protocol/store';
import { acceptedWhileUnsent, acceptedWhileUnsentNotice, unwatchUnsent, watchUnsent } from './unsentWatch';

// Fictitious quotes only (D-031).
const quote = (id: string, status: string, title = 'Ramo ficticio'): LocalRecord => ({
  entity: 'quote', id, revision: 3, lastOpId: null, updatedBy: 'D2', seq: 9, deleted: false, fields: { status, title },
});

describe('#262 (n2): the phone that tapped «No la mandé» hears about the partner\'s answer', () => {
  it('tells once when the quote came back accepted, and stops watching it', async () => {
    const store = new MemoryRecordStore();
    await watchUnsent(store, 'q1');
    await store.applyPullPage([quote('q1', 'borrador')], {});
    expect(await acceptedWhileUnsent(store)).toEqual([]);

    await store.applyPullPage([quote('q1', 'aceptada')], {});
    expect(await acceptedWhileUnsent(store)).toEqual(['Ramo ficticio']);
    expect(await acceptedWhileUnsent(store)).toEqual([]);
  });

  it('says nothing when it was sent again here, answered otherwise or deleted', async () => {
    const store = new MemoryRecordStore();
    for (const id of ['q1', 'q2', 'q3']) await watchUnsent(store, id);
    await unwatchUnsent(store, 'q1');
    await store.applyPullPage([quote('q1', 'aceptada'), quote('q2', 'rechazada'), { ...quote('q3', 'borrador'), deleted: true }], {});
    expect(await acceptedWhileUnsent(store)).toEqual([]);
    expect(await store.getMeta('unsentQuotes')).toBeNull();
  });

  it('the sentence names the quote', () => {
    expect(acceptedWhileUnsentNotice(['Ramo ficticio'])).toBe('Tu socia ya tenía la respuesta de la clienta: «Ramo ficticio» quedó aceptada.');
    expect(acceptedWhileUnsentNotice(['', 'Otro'])).toContain('2 cotizaciones');
  });
});
