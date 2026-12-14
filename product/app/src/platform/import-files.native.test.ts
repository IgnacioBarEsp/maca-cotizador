import { describe, expect, it, vi } from 'vitest';
import { XLSB_MIME, XLSX_MIME } from '../catalog/xlsx';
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

  it('ofrece Excel en el selector y lee bytes solo al solicitarlos', async () => {
    const payload = new Uint8Array([0x50, 0x4b, 0x03, 0x04]);
    const bytes = vi.fn(async () => payload);
    const text = vi.fn();
    pick.mockResolvedValue({ name: 'Insumos ficticios.xlsx', size: payload.length, type: XLSX_MIME, bytes, text });
    const file = await pickNativeSheet();

    expect(pick).toHaveBeenCalledWith({
      mimeTypes: expect.arrayContaining([XLSX_MIME, XLSB_MIME]),
      multipleFiles: false,
    });
    expect(file).toMatchObject({ name: 'Insumos ficticios.xlsx', type: XLSX_MIME });
    expect(bytes).not.toHaveBeenCalled();
    expect(await file?.bytes()).toEqual(payload);
    expect(text).not.toHaveBeenCalled();
  });
});
