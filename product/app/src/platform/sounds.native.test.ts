import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  sounds: true,
  native: true as boolean,
  setAudioModeAsync: vi.fn(async (_mode: object) => {}),
  players: [] as Array<{ source: unknown; play: ReturnType<typeof vi.fn>; seekTo: ReturnType<typeof vi.fn> }>,
}));
vi.mock('expo', () => ({ requireOptionalNativeModule: (name: string) => (mocks.native && name === 'ExpoAudio' ? {} : null) }));
vi.mock('./preferences', () => ({ phonePreferences: { getSnapshot: () => ({ sounds: mocks.sounds }) } }));
vi.mock('./sound-files', () => ({
  SOUND_FILES: { liston: 1, firma: 2, pago: 3, pagoCompleto: 4, agua: 5, petalo: 6, clienta: 7 },
}));
const workingAudio = vi.hoisted(() => () => ({
  setAudioModeAsync: (mode: object) => mocks.setAudioModeAsync(mode),
  createAudioPlayer: (source: unknown) => {
    const player = { source, play: vi.fn(), seekTo: vi.fn(async () => {}) };
    mocks.players.push(player);
    return player;
  },
}));
vi.mock('expo-audio', () => workingAudio());

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  mocks.sounds = true;
  mocks.native = true;
  mocks.players.length = 0;
  mocks.setAudioModeAsync.mockReset().mockResolvedValue(undefined);
});
afterEach(() => vi.resetModules());

describe('sonidos del teléfono', () => {
  it('fija una vez el modo que calla en silencio y no pausa otras apps, y toca la toma de cada momento', async () => {
    const { playSound, soundsSupported } = await import('./sounds.native');
    expect(soundsSupported).toBe(true);
    playSound('liston');
    playSound('agua');
    await settle();
    expect(mocks.setAudioModeAsync).toHaveBeenCalledExactlyOnceWith({
      playsInSilentMode: false, interruptionMode: 'mixWithOthers', shouldPlayInBackground: false,
    });
    expect(mocks.players.map((player) => player.source)).toEqual([1, 5]);
    expect(mocks.players.every((player) => player.play.mock.calls.length === 1)).toBe(true);
  });

  it('una toma repetida vuelve a empezar en el mismo reproductor en lugar de encimarse', async () => {
    const { playSound } = await import('./sounds.native');
    playSound('petalo');
    await settle();
    playSound('petalo');
    await settle();
    expect(mocks.players).toHaveLength(1);
    expect(mocks.players[0]!.seekTo).toHaveBeenCalledExactlyOnceWith(0);
    expect(mocks.players[0]!.play).toHaveBeenCalledTimes(2);
  });

  it('con «Sonidos» apagado no carga el audio ni toca nada, y al encender vuelve a sonar', async () => {
    const { playSound } = await import('./sounds.native');
    mocks.sounds = false;
    playSound('firma');
    await settle();
    expect(mocks.setAudioModeAsync).not.toHaveBeenCalled();
    expect(mocks.players).toHaveLength(0);
    mocks.sounds = true;
    playSound('firma');
    await settle();
    expect(mocks.players.map((player) => player.source)).toEqual([2]);
  });

  it('sigue en silencio, sin fallar, si falta el módulo nativo o no se puede fijar el modo', async () => {
    // An older APK: the native module is missing, so expo-audio is never imported (Metro would report it as fatal).
    mocks.native = false;
    let imported = false;
    vi.doMock('expo-audio', () => { imported = true; return workingAudio(); });
    const missing = await import('./sounds.native');
    expect(() => missing.playSound('pago')).not.toThrow();
    await settle();
    expect(imported).toBe(false);
    expect(mocks.players).toHaveLength(0);
    vi.resetModules();
    mocks.native = true;
    vi.doMock('expo-audio', () => workingAudio());
    mocks.setAudioModeAsync.mockRejectedValue(new Error('sin sesión de audio'));
    const unset = await import('./sounds.native');
    unset.playSound('pago');
    await settle();
    unset.playSound('pago');
    await settle();
    expect(mocks.setAudioModeAsync).toHaveBeenCalledOnce();
    expect(mocks.players).toHaveLength(0);
  });
});

describe('sonido del pago', () => {
  it('suenan las monedas solo cuando el pago cubre el saldo que quedaba', async () => {
    const { paymentCue } = await import('./sounds.native');
    expect(paymentCue(50_000n, 50_000)).toBe('pagoCompleto');
    expect(paymentCue(50_000n, 60_000)).toBe('pagoCompleto');
    expect(paymentCue(50_000n, 49_999)).toBe('pago');
    expect(paymentCue(0n, 10_000)).toBe('pago');
  });
});

describe('sonidos en la web', () => {
  it('no hay sonidos y el ajuste no se ofrece', async () => {
    const web = await import('./sounds');
    expect(web.soundsSupported).toBe(false);
    expect(() => web.playSound('liston')).not.toThrow();
  });
});
