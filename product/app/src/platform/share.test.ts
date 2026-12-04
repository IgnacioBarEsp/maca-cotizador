import type { View } from 'react-native';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { prepareQuoteImage, shareQuoteText } from './share';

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

  it('abre una sola acción con el PNG y su pie de foto', async () => {
    const share = vi.fn();
    const canShare = vi.fn().mockReturnValue(true);
    vi.stubGlobal('navigator', { share, canShare });
    const view = {} as View;
    captureRef.mockResolvedValue('iVBORw0KGgo=');

    const prepared = await prepareQuoteImage(view);
    expect(captureRef).toHaveBeenCalledWith(view, { format: 'png', result: 'base64' });
    expect(share).not.toHaveBeenCalled();
    if ('problem' in prepared) throw new Error(prepared.problem);
    await expect(prepared.share('Cotización de prueba')).resolves.toBe('shared');
    expect(share).toHaveBeenCalledTimes(1);
    expect(share).toHaveBeenCalledWith({ files: [expect.objectContaining({ name: 'cotizacion-maca.png', type: 'image/png', size: 8 })], text: 'Cotización de prueba' });
  });

  it('comparte el texto y descarga el PNG cuando el navegador solo comparte texto', async () => {
    const share = vi.fn();
    const canShare = vi.fn(({ files }: ShareData) => !files);
    const link = { href: '', download: '', click: vi.fn() };
    vi.stubGlobal('navigator', { share, canShare });
    vi.stubGlobal('document', { createElement: () => link });
    captureRef.mockResolvedValue('iVBORw0KGgo=');

    const prepared = await prepareQuoteImage({} as View, { name: 'comprobante-maca.png' });
    if ('problem' in prepared) throw new Error(prepared.problem);
    await expect(prepared.share('Texto público')).resolves.toBe('downloaded');
    expect(share).toHaveBeenCalledExactlyOnceWith({ text: 'Texto público' });
    expect(link.download).toBe('comprobante-maca.png');
    expect(link.click).toHaveBeenCalledTimes(1);
    prepared.release();
  });

  it('deja disponible el texto si falla la captura', async () => {
    const share = vi.fn();
    vi.stubGlobal('navigator', { share, canShare: () => true });
    captureRef.mockRejectedValue(new Error('capture failed'));

    await expect(prepareQuoteImage({} as View)).resolves.toHaveProperty('problem');
    await expect(shareQuoteText('Cotización de prueba')).resolves.toBe('shared');
  });

  it('revoca una URL creada tras release() mientras shareQuoteText estaba en curso (#172)', async () => {
    vi.useFakeTimers();
    try {
      let finishClipboard!: () => void;
      const writeText = vi.fn(() => new Promise<void>((resolve) => { finishClipboard = resolve; }));
      const revokeObjectURL = vi.fn();
      const createObjectURL = vi.fn(() => 'blob:late');
      vi.stubGlobal('navigator', { clipboard: { writeText } });
      vi.stubGlobal('URL', { createObjectURL, revokeObjectURL });
      vi.stubGlobal('document', { createElement: () => ({ href: '', download: '', click: vi.fn() }) });
      captureRef.mockResolvedValue('iVBORw0KGgo=');

      const prepared = await prepareQuoteImage({} as View);
      if ('problem' in prepared) throw new Error(prepared.problem);
      const sharing = prepared.share('Texto pendiente');
      expect(writeText).toHaveBeenCalledTimes(1);
      prepared.release();
      finishClipboard();
      await expect(sharing).resolves.toBe('downloaded-and-copied');
      expect(createObjectURL).toHaveBeenCalledTimes(1);
      vi.runAllTimers();
      expect(revokeObjectURL).toHaveBeenCalledWith('blob:late');
    } finally {
      vi.useRealTimers();
    }
  });
});
