import type { View } from 'react-native';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { canShareQuoteImage, prepareQuoteImage, shareQuoteText } from './share';

const { captureRef } = vi.hoisted(() => ({ captureRef: vi.fn() }));
vi.mock('react-native-view-shot', () => ({ captureRef }));

beforeEach(() => {
  captureRef.mockReset();
});
afterEach(() => vi.unstubAllGlobals());

describe('compartir en el navegador', () => {
  it('copia el texto cuando no existe la hoja de compartir', async () => {
    const writeText = vi.fn();
    vi.stubGlobal('navigator', { clipboard: { writeText } });

    await expect(shareQuoteText('Cotización de prueba')).resolves.toBe('copied');
    expect(writeText).toHaveBeenCalledWith('Cotización de prueba');
  });

  it('si se cierra la hoja, no copia el texto en el portapapeles', async () => {
    const share = vi.fn().mockRejectedValue(new DOMException('dismissed', 'AbortError'));
    const writeText = vi.fn();
    vi.stubGlobal('navigator', { share, clipboard: { writeText } });

    await expect(shareQuoteText('Cotización de prueba')).resolves.toBe('cancelled');
    expect(writeText).not.toHaveBeenCalled();
  });

  it('prepara el PNG por separado y lo comparte como archivo', async () => {
    const share = vi.fn();
    const canShare = vi.fn().mockReturnValue(true);
    vi.stubGlobal('navigator', { share, canShare });
    const view = {} as View;
    captureRef.mockResolvedValue('iVBORw0KGgo=');

    const prepared = await prepareQuoteImage(view);
    expect(captureRef).toHaveBeenCalledWith(view, { format: 'png', result: 'base64' });
    expect(share).not.toHaveBeenCalled();
    if ('problem' in prepared) throw new Error(prepared.problem);
    await expect(prepared.share()).resolves.toBe('shared');
    expect(share).toHaveBeenCalledWith({ files: [expect.objectContaining({ name: 'cotizacion-maca.png', type: 'image/png', size: 8 })] });
  });

  it('no captura si el navegador solo comparte texto', async () => {
    const share = vi.fn();
    const canShare = vi.fn(({ files }: ShareData) => !files);
    vi.stubGlobal('navigator', { share, canShare });

    await expect(canShareQuoteImage()).resolves.toBe(false);
    await expect(prepareQuoteImage({} as View)).resolves.toHaveProperty('problem');
    expect(captureRef).not.toHaveBeenCalled();
    await expect(shareQuoteText('Cotización de prueba')).resolves.toBe('shared');
  });

  it('deja disponible el texto si falla la captura', async () => {
    const share = vi.fn();
    vi.stubGlobal('navigator', { share, canShare: () => true });
    captureRef.mockRejectedValue(new Error('capture failed'));

    await expect(prepareQuoteImage({} as View)).resolves.toHaveProperty('problem');
    await expect(shareQuoteText('Cotización de prueba')).resolves.toBe('shared');
  });
});
