import type { View } from 'react-native';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanShareCache, prepareQuoteImage, shareQuoteText } from './share.native';

const file = 'file:///cache/comprobante-maca123.png';
const mocks = vi.hoisted(() => ({
  open: vi.fn(), text: vi.fn(), setStringAsync: vi.fn(), captureRef: vi.fn(), releaseCapture: vi.fn(), secure: new Map<string, string>(),
}));
vi.mock('react-native', () => ({ Platform: { OS: 'android' }, Share: { share: mocks.text, sharedAction: 'sharedAction', dismissedAction: 'dismissedAction' } }));
vi.mock('react-native-share', () => ({ default: { open: mocks.open } }));
vi.mock('react-native-view-shot', () => ({ captureRef: mocks.captureRef, releaseCapture: mocks.releaseCapture }));
vi.mock('expo-clipboard', () => ({ setStringAsync: mocks.setStringAsync }));
vi.mock('expo-secure-store', () => ({
  getItemAsync: async (key: string) => mocks.secure.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => { mocks.secure.set(key, value); },
  deleteItemAsync: async (key: string) => { mocks.secure.delete(key); },
}));

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers();
  mocks.secure.clear();
  mocks.captureRef.mockResolvedValue(file);
});
afterEach(() => vi.useRealTimers());

async function image() {
  const prepared = await prepareQuoteImage({} as View, { name: 'comprobante-maca.png' });
  if ('problem' in prepared) throw new Error(prepared.problem);
  return prepared;
}

describe('comprobante Android', () => {
  it('adjunta PNG y texto en la misma intención de WhatsApp y libera el archivo después del plazo', async () => {
    mocks.open.mockResolvedValue({ success: true, message: 'com.whatsapp.ContactPicker' });
    const prepared = await image();
    await expect(prepared.share('Pie público')).resolves.toBe('shared');
    expect(mocks.open).toHaveBeenCalledExactlyOnceWith({
      url: file, type: 'image/png', message: 'Pie público', failOnCancel: false, useInternalStorage: true,
    });
    expect(mocks.setStringAsync).not.toHaveBeenCalled();
    prepared.release();
    await cleanShareCache();
    expect(mocks.releaseCapture).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(5 * 60_000 + 1);
    await cleanShareCache();
    expect(mocks.releaseCapture).toHaveBeenCalledExactlyOnceWith(file);
    expect(mocks.secure.size).toBe(0);
  });

  it('copia el texto de respaldo para otros destinatarios y limpia al olvidar la cuenta', async () => {
    mocks.open.mockResolvedValue({ success: true, message: 'otro.selector' });
    mocks.setStringAsync.mockResolvedValue(true);
    const prepared = await image();
    await expect(prepared.share('Texto público')).resolves.toBe('image-and-copied');
    expect(mocks.setStringAsync).toHaveBeenCalledExactlyOnceWith('Texto público');
    await cleanShareCache(true);
    expect(mocks.releaseCapture).toHaveBeenCalledExactlyOnceWith(file);
  });

  it('cierra el selector sin copiar y retira el archivo cancelado', async () => {
    mocks.open.mockResolvedValue({ success: false, dismissedAction: true });
    const prepared = await image();
    await expect(prepared.share('Texto público')).resolves.toBe('cancelled');
    expect(mocks.setStringAsync).not.toHaveBeenCalled();
    expect(mocks.releaseCapture).toHaveBeenCalledExactlyOnceWith(file);
  });

  it('Android cierra la hoja con el mensaje CANCELED y sin dismissedAction: también es cancelada (P-06)', async () => {
    mocks.open.mockResolvedValue({ success: false, message: 'CANCELED' });
    const prepared = await image();
    await expect(prepared.share('Texto público')).resolves.toBe('cancelled');
  });

  it('el texto solo no distingue: Android siempre contesta que se compartió, y por eso existe «No la mandé» (P-06)', async () => {
    mocks.text.mockResolvedValue({ action: 'sharedAction', activityType: null });
    await expect(shareQuoteText('Texto público')).resolves.toBe('shared');
    mocks.text.mockResolvedValue({ action: 'dismissedAction' });
    await expect(shareQuoteText('Texto público')).resolves.toBe('cancelled');
  });

  it('distingue fallo de recaptura al volver a compartir para habilitar Compartir texto (#173)', async () => {
    mocks.open.mockResolvedValueOnce({ success: true, message: 'com.whatsapp.ContactPicker' });
    const prepared = await image();
    await expect(prepared.share('Primer envío')).resolves.toBe('shared');
    mocks.captureRef.mockRejectedValueOnce(new Error('capture fail'));
    await expect(prepared.share('Segundo envío')).resolves.toEqual({
      problem: 'No pudimos preparar la imagen. Puedes compartir el texto.',
    });
  });
});
