import { describe, expect, it, vi } from 'vitest';
import type { ShareResult } from '../platform/share-result';
import type { QuoteRecord } from './repository';
import { sendDraft } from './send';

const quote = { id: 'cotizacion-ficticia', status: 'enviada' } as QuoteRecord;

function sheet(result: ShareResult, covers: boolean) {
  let open = () => {};
  const stop = vi.fn();
  return {
    stop,
    onSheetOpen: (task: () => void) => { open = task; return stop; },
    share: vi.fn(async () => { if (covers) open(); return result; }),
  };
}

describe('enviar un borrador (P-06)', () => {
  it.each(['shared', 'unknown', 'copied', 'downloaded', 'downloaded-and-copied'] as const)('«%s» lo deja por responder con una sola escritura', async (result) => {
    const { stop, ...phone } = sheet(result, false);
    const write = vi.fn(async () => quote);
    const undo = vi.fn();
    expect(await sendDraft({ ...phone, write, undo })).toEqual({ result, quote });
    expect(write).toHaveBeenCalledTimes(1);
    expect(undo).not.toHaveBeenCalled();
    expect(stop).toHaveBeenCalledTimes(1);
  });

  it('un cierre seguro o un error antes de abrir la hoja no escriben nada', async () => {
    for (const result of ['cancelled', { problem: 'No abrió.' }] as const) {
      const { stop: _stop, ...phone } = sheet(result, false);
      const write = vi.fn(async () => quote);
      expect(await sendDraft({ ...phone, write, undo: vi.fn() })).toEqual({ result, quote: null });
      expect(write).not.toHaveBeenCalled();
    }
  });

  it('si la app pasó a segundo plano y la hoja no abrió, regresa lo que se había escrito', async () => {
    const { stop: _stop, ...phone } = sheet({ problem: 'No abrió.' }, true);
    const undo = vi.fn(async () => quote);
    expect((await sendDraft({ ...phone, write: async () => quote, undo })).quote).toBeNull();
    expect(undo).toHaveBeenCalledExactlyOnceWith(quote);
  });

  it('si tampoco se pudo deshacer, dice que quedó por responder para poder corregirla', async () => {
    for (const undo of [async () => null, async () => { throw new Error('sin espacio'); }]) {
      const { stop: _stop, ...phone } = sheet({ problem: 'No abrió.' }, true);
      expect(await sendDraft({ ...phone, write: async () => quote, undo })).toEqual({ result: { problem: 'No abrió.' }, quote });
    }
  });

  it('si no se pudo escribir con la hoja abierta, lo intenta al volver', async () => {
    for (const failure of [async () => null, async () => { throw new Error('sin espacio'); }]) {
      const { stop: _stop, ...phone } = sheet('unknown', true);
      const write = vi.fn<() => Promise<QuoteRecord | null>>().mockImplementationOnce(failure).mockResolvedValue(quote);
      expect(await sendDraft({ ...phone, write, undo: vi.fn() })).toEqual({ result: 'unknown', quote });
      expect(write).toHaveBeenCalledTimes(2);
    }
  });
});
