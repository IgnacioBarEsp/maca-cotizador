import type { View } from 'react-native';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { QuoteRecord } from '../quote/repository';
import { sendDraft } from '../quote/send';
import { cleanShareCache, onShareSheetOpen, prepareQuoteImage, shareQuoteText } from './share.native';

const file = 'file:///cache/comprobante-maca123.png';
const mocks = vi.hoisted(() => ({
  open: vi.fn(), text: vi.fn(), platform: { OS: 'android' }, listeners: new Set<(state: string) => void>(), captureRef: vi.fn(), releaseCapture: vi.fn(), secure: new Map<string, string>(),
}));
vi.mock('react-native', () => ({
  Platform: mocks.platform,
  AppState: { addEventListener: (_event: string, listener: (state: string) => void) => {
    mocks.listeners.add(listener);
    return { remove: () => mocks.listeners.delete(listener) };
  } },
  Share: { share: mocks.text, sharedAction: 'sharedAction', dismissedAction: 'dismissedAction' },
}));
vi.mock('react-native-share', () => ({ default: { open: mocks.open } }));
vi.mock('react-native-view-shot', () => ({ captureRef: mocks.captureRef, releaseCapture: mocks.releaseCapture }));
vi.mock('expo-secure-store', () => ({
  getItemAsync: async (key: string) => mocks.secure.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => { mocks.secure.set(key, value); },
  deleteItemAsync: async (key: string) => { mocks.secure.delete(key); },
}));

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers();
  mocks.secure.clear();
  mocks.listeners.clear();
  mocks.platform.OS = 'android';
  mocks.captureRef.mockResolvedValue(file);
});
afterEach(() => vi.useRealTimers());

async function image() {
  const prepared = await prepareQuoteImage({} as View, { name: 'comprobante-maca.png' });
  if ('problem' in prepared) throw new Error(prepared.problem);
  return prepared;
}

const appState = (state: 'active' | 'background') => { for (const listener of [...mocks.listeners]) listener(state); };
/** What react-native-share 12.3.1 answers on Android when the florist is back, also after she chose WhatsApp. */
const CANCELED = { success: false, message: 'CANCELED', dismissedAction: true };

describe('comprobante Android', () => {
  it('adjunta PNG y texto en la misma intención de WhatsApp y libera el archivo después del plazo', async () => {
    mocks.open.mockResolvedValue(CANCELED);
    const prepared = await image();
    await expect(prepared.share('Pie público')).resolves.toBe('unknown');
    expect(mocks.open).toHaveBeenCalledExactlyOnceWith({
      url: file, type: 'image/png', message: 'Pie público', failOnCancel: false, useInternalStorage: true,
    });
    prepared.release();
    await cleanShareCache();
    expect(mocks.releaseCapture).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(5 * 60_000 + 1);
    await cleanShareCache();
    expect(mocks.releaseCapture).toHaveBeenCalledExactlyOnceWith(file);
    expect(mocks.secure.size).toBe(0);
  });

  it.each([
    ['dice CANCELED', CANCELED],
    ['nombra WhatsApp', { success: true, message: 'com.whatsapp/com.whatsapp.ContactPicker' }],
    ['nombra otra app', { success: true, message: 'otro.selector' }],
    ['dice OK sin app', { success: true, message: 'OK' }],
  ])('cuando la biblioteca %s, no se sabe qué pasó y la imagen sigue para quien la lea (P-06)', async (_case, reply) => {
    mocks.open.mockResolvedValue(reply);
    const prepared = await image();
    await expect(prepared.share('Texto público')).resolves.toBe('unknown');
    await vi.advanceTimersByTimeAsync(4 * 60_000);
    await cleanShareCache();
    expect(mocks.releaseCapture).not.toHaveBeenCalled();
    await cleanShareCache(true);
    expect(mocks.releaseCapture).toHaveBeenCalledExactlyOnceWith(file);
  });

  it('solo un error al abrir la hoja cuenta como no compartido, y entonces la imagen se borra', async () => {
    mocks.open.mockRejectedValue(new Error('not_available'));
    const prepared = await image();
    await expect(prepared.share('Texto público')).resolves.toEqual({ problem: 'No pudimos compartir la imagen. Intenta de nuevo.' });
    expect(mocks.releaseCapture).toHaveBeenCalledExactlyOnceWith(file);
    mocks.text.mockRejectedValue(new Error('E_UNABLE_TO_OPEN_DIALOG'));
    await expect(shareQuoteText('Texto público')).resolves.toEqual({ problem: 'No pudimos compartir el texto. Intenta de nuevo.' });
    expect(mocks.listeners.size).toBe(0);
  });

  it('el texto solo espera a que la florista regrese, y tampoco sabe qué pasó (P-06)', async () => {
    mocks.text.mockResolvedValue({ action: 'sharedAction', activityType: null });
    const answered = vi.fn();
    const sharing = shareQuoteText('Texto público').then(answered);
    await vi.advanceTimersByTimeAsync(100);
    appState('background');
    await vi.advanceTimersByTimeAsync(60_000);
    expect(answered).not.toHaveBeenCalled();
    appState('active');
    await sharing;
    expect(answered).toHaveBeenCalledExactlyOnceWith('unknown');
    expect(mocks.listeners.size).toBe(0);

    // A sheet that does not pause the app does not leave the screen waiting.
    const inPlace = shareQuoteText('Texto público');
    await vi.advanceTimersByTimeAsync(1500);
    await expect(inPlace).resolves.toBe('unknown');
  });

  it('en iOS el sistema sí avisa el cierre: no se compartió y la imagen se borra', async () => {
    mocks.platform.OS = 'ios';
    mocks.open.mockResolvedValue({ success: false, message: '', dismissedAction: true });
    const prepared = await image();
    await expect(prepared.share('Texto público')).resolves.toBe('cancelled');
    expect(mocks.releaseCapture).toHaveBeenCalledExactlyOnceWith(file);
    mocks.text.mockResolvedValue({ action: 'dismissedAction' });
    await expect(shareQuoteText('Texto público')).resolves.toBe('cancelled');
    expect(onShareSheetOpen(() => {})).toBeTypeOf('function');
    expect(mocks.listeners.size).toBe(0);
  });

  it('la mandó por WhatsApp y la biblioteca contesta CANCELED: queda por responder desde que abre la hoja (P-06)', async () => {
    let back!: (reply: object) => void;
    mocks.open.mockReturnValue(new Promise((resolve) => { back = resolve; }));
    const prepared = await image();
    const quote = { status: 'enviada' } as QuoteRecord;
    const write = vi.fn(async () => quote);
    const undo = vi.fn();
    const sending = sendDraft({ share: () => prepared.share('Texto público'), onSheetOpen: onShareSheetOpen, write, undo });
    await vi.advanceTimersByTimeAsync(0);
    expect(write).not.toHaveBeenCalled();
    // The sheet covers the app. From here on Android may close it, so the state is already written.
    appState('background');
    expect(write).toHaveBeenCalledTimes(1);
    appState('active');
    back(CANCELED);
    await expect(sending).resolves.toEqual({ result: 'unknown', quote });
    expect(write).toHaveBeenCalledTimes(1);
    expect(undo).not.toHaveBeenCalled();
    expect(mocks.listeners.size).toBe(0);
  });

  it('distingue fallo de recaptura al volver a compartir para habilitar Compartir texto (#173)', async () => {
    mocks.open.mockResolvedValueOnce(CANCELED);
    const prepared = await image();
    await expect(prepared.share('Primer envío')).resolves.toBe('unknown');
    mocks.captureRef.mockRejectedValueOnce(new Error('capture fail'));
    await expect(prepared.share('Segundo envío')).resolves.toEqual({
      problem: 'No pudimos preparar la imagen. Puedes compartir el texto.',
    });
  });
});
