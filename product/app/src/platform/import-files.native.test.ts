import { describe, expect, it, vi } from 'vitest';
import { pickNativeSheet } from './import-files.native';

const pick = vi.hoisted(() => vi.fn());
vi.mock('expo', () => ({ requireNativeModule: () => ({ pickFileAsync: pick }) }));

describe('selector de listas en el teléfono', () => {
  it('elige un archivo de texto y lo lee solo al solicitarlo', async () => {
    const text = vi.fn(async () => 'nombre,tipo,unidad,precio_paquete\nRosa ficticia,flor,tallo,10');
    pick.mockResolvedValue({ size: 60, text });
    const file = await pickNativeSheet();
    expect(pick).toHaveBeenCalledWith({ mimeTypes: expect.arrayContaining(['text/csv']), multipleFiles: false });
    expect(file?.size).toBe(60);
    expect(text).not.toHaveBeenCalled();
    expect(await file?.text()).toContain('Rosa ficticia');
  });

  it('trata la cancelación como volver y propaga los fallos de lectura del selector', async () => {
    pick.mockRejectedValueOnce({ code: 'ERR_PICKER_CANCELLED' }).mockRejectedValueOnce(new Error('no disponible'));
    await expect(pickNativeSheet()).resolves.toBeNull();
    await expect(pickNativeSheet()).rejects.toThrow('no disponible');
  });
});
