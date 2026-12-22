import { describe, expect, it, vi } from 'vitest';
import { PREFERENCES_KEY } from '../platform/preferences-store';
import { loadPrefs117, savePrefs117 } from './prefs117';
import {
  AGENDA_PHONE_STYLE_118,
  AGENDA_STYLES_118,
  DEFAULT_WORKSHOP_STYLE_118,
  POST_IT_CHANGES_118,
  applyWorkshopStyle118,
  clearWorkshopStyle118,
  phoneAgendaStyle118,
  postItMechanism118,
  readWorkshopStyle118,
  saveWorkshopStyle118,
  workshopStyle118Css,
} from './workshopStyle118';

function memoryStorage(seed?: Record<string, unknown>) {
  const data = new Map<string, string>();
  if (seed) data.set(PREFERENCES_KEY, JSON.stringify(seed));
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value); },
    removeItem: (key: string) => { data.delete(key); },
  };
}

describe('preferencias de Agenda v1.18 (#651, P-134)', () => {
  it('enumera exactamente los seis estilos en orden y con su mapping de teléfono', () => {
    expect(AGENDA_STYLES_118.map((style) => style.label)).toEqual([
      'Corcho', 'Pizarra', 'Kraft', 'Libreta', 'Casillas', 'Foto',
    ]);
    expect(AGENDA_PHONE_STYLE_118).toEqual({
      corcho: 'corcho', pizarra: 'pizarra', kraft: 'kraft', libreta: 'libreta', casillas: 'libreta', foto: 'libreta',
    });
    expect(phoneAgendaStyle118('corcho')).toEqual({ style: 'corcho', bigPhoto: false });
    expect(phoneAgendaStyle118('pizarra')).toEqual({ style: 'pizarra', bigPhoto: false });
    expect(phoneAgendaStyle118('kraft')).toEqual({ style: 'kraft', bigPhoto: false });
    expect(phoneAgendaStyle118('libreta')).toEqual({ style: 'libreta', bigPhoto: false });
    expect(phoneAgendaStyle118('casillas')).toEqual({ style: 'libreta', bigPhoto: false });
    expect(phoneAgendaStyle118('foto')).toEqual({ style: 'libreta', bigPhoto: true });
  });

  it('expone exactamente tres cambios de post-it y usa gis en Pizarra', () => {
    expect(POST_IT_CHANGES_118.map((change) => change.label)).toEqual(['Se arranca', 'Se colorea', 'Otro encima']);
    expect(postItMechanism118('corcho', 'arranca')).toBe('arranca');
    expect(postItMechanism118('kraft', 'colorea')).toBe('colorea');
    expect(postItMechanism118('libreta', 'encima')).toBe('encima');
    expect(postItMechanism118('pizarra', 'arranca')).toBe('gis');
    expect(workshopStyle118Css).toContain('html[data-agenda-style="pizarra"]');
    expect(workshopStyle118Css).not.toContain('view-transition');
  });

  it('lee Corcho y Se arranca por omisión o con valores inválidos, y conserva valores válidos', () => {
    expect(DEFAULT_WORKSHOP_STYLE_118).toEqual({ agendaStyle: 'corcho', postItChange: 'arranca' });
    expect(readWorkshopStyle118(memoryStorage())).toEqual(DEFAULT_WORKSHOP_STYLE_118);
    expect(readWorkshopStyle118(memoryStorage({ agendaStyle: 'inexistente', postItChange: 'otro' }))).toEqual(DEFAULT_WORKSHOP_STYLE_118);
    expect(readWorkshopStyle118(memoryStorage({ agendaStyle: 'foto', postItChange: 'encima' }))).toEqual({ agendaStyle: 'foto', postItChange: 'encima' });
    expect(readWorkshopStyle118(memoryStorage({ tarjeta: 'E', cambio: 'B' }))).toEqual({ agendaStyle: 'casillas', postItChange: 'colorea' });
  });

  it('regresión P-134: tarjeta usa A Corcho/B Pizarra/C Kraft/D Libreta y agtel usa su tabla de teléfono', () => {
    // `tarjeta` es el código de escritorio P-134; no debe interpretarse con la tabla de `agtel`.
    expect(readWorkshopStyle118(memoryStorage({ tarjeta: 'A' })).agendaStyle).toBe('corcho');
    expect(readWorkshopStyle118(memoryStorage({ tarjeta: 'B' })).agendaStyle).toBe('pizarra');
    expect(readWorkshopStyle118(memoryStorage({ tarjeta: 'C' })).agendaStyle).toBe('kraft');
    expect(readWorkshopStyle118(memoryStorage({ tarjeta: 'D' })).agendaStyle).toBe('libreta');
    expect(readWorkshopStyle118(memoryStorage({ tarjeta: 'E' })).agendaStyle).toBe('casillas');
    expect(readWorkshopStyle118(memoryStorage({ tarjeta: 'F' })).agendaStyle).toBe('foto');

    // `agtel` es el código de teléfono legado: A Libreta, B Corcho, C Pizarra, D Kraft.
    expect(readWorkshopStyle118(memoryStorage({ agtel: 'A' })).agendaStyle).toBe('libreta');
    expect(readWorkshopStyle118(memoryStorage({ agtel: 'B' })).agendaStyle).toBe('corcho');
    expect(readWorkshopStyle118(memoryStorage({ agtel: 'C' })).agendaStyle).toBe('pizarra');
    expect(readWorkshopStyle118(memoryStorage({ agtel: 'D' })).agendaStyle).toBe('kraft');

    // El estilo de escritorio (`tarjeta`) manda sobre el código derivado de teléfono (`agtel`).
    expect(readWorkshopStyle118(memoryStorage({ tarjeta: 'B', agtel: 'A' })).agendaStyle).toBe('pizarra');
    // Si `tarjeta` falta o es inválida, `agtel` sirve de respaldo con su propia tabla.
    expect(readWorkshopStyle118(memoryStorage({ tarjeta: 'Z', agtel: 'C' })).agendaStyle).toBe('pizarra');
    // El alias semántico manda y nunca se confunde con una letra de código.
    expect(readWorkshopStyle118(memoryStorage({ agendaStyle: 'libreta', tarjeta: 'A', agtel: 'B' })).agendaStyle).toBe('libreta');
    expect(readWorkshopStyle118(memoryStorage({ agendaStyle: 'A', tarjeta: 'B', agtel: 'A' })).agendaStyle).toBe('pizarra');
  });

  it('escribe en la misma clave y conserva la API y el resto de prefs117', () => {
    const storage = memoryStorage({ appearance: 'night', audio: true, pin: true, otroAjuste: 'se conserva' });
    vi.stubGlobal('localStorage', storage);
    try {
      vi.stubGlobal('window', { addEventListener() {}, removeEventListener() {} });
      saveWorkshopStyle118({ agendaStyle: 'kraft', postItChange: 'colorea' });
      const raw = JSON.parse(storage.getItem(PREFERENCES_KEY) ?? '{}');
      expect(raw).toMatchObject({
        appearance: 'night', audio: true, pin: true, otroAjuste: 'se conserva',
        agendaStyle: 'kraft', postItChange: 'colorea',
        // Compatibilidad: mismos códigos separados que el borrador P-134.
        tarjeta: 'C', agtel: 'D', cambio: 'B',
      });
      expect(readWorkshopStyle118()).toEqual({ agendaStyle: 'kraft', postItChange: 'colorea' });
      expect(readWorkshopStyle118(memoryStorage({ tarjeta: raw.tarjeta, agtel: raw.agtel }))).toEqual({
        agendaStyle: 'kraft', postItChange: 'arranca',
      });
      expect(loadPrefs117()).toMatchObject({ appearance: 'night', audio: true, pin: true });
      savePrefs117({ ...loadPrefs117(), vibration: true });
      expect(readWorkshopStyle118()).toEqual({ agendaStyle: 'kraft', postItChange: 'colorea' });

      saveWorkshopStyle118({ agendaStyle: 'foto' });
      const phoneRaw = JSON.parse(storage.getItem(PREFERENCES_KEY) ?? '{}');
      expect(phoneRaw).toMatchObject({ tarjeta: 'F', agtel: 'A' });
      const fromLegacy = readWorkshopStyle118(memoryStorage({ tarjeta: phoneRaw.tarjeta, agtel: phoneRaw.agtel }));
      expect(fromLegacy.agendaStyle).toBe('foto');
      expect(phoneAgendaStyle118(fromLegacy.agendaStyle)).toEqual({ style: 'libreta', bigPhoto: true });
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('aplica y limpia atributos de estilo, teléfono, foto grande y cambio de post-it', () => {
    const attrs = new Map<string, string>();
    const root = {
      setAttribute(name: string, value: string) { attrs.set(name, value); },
      removeAttribute(name: string) { attrs.delete(name); },
    };
    expect(applyWorkshopStyle118(root, { agendaStyle: 'foto', postItChange: 'encima' })).toEqual({
      style: 'foto', phone: 'libreta', bigPhoto: true, postItChange: 'encima', changeMechanism: 'encima',
    });
    expect(Object.fromEntries(attrs)).toEqual({
      'data-agenda-style': 'foto',
      'data-agenda-phone-style': 'libreta',
      'data-agenda-big-photo': 'true',
      'data-postit-change': 'encima',
      'data-postit-mechanism': 'encima',
    });
    applyWorkshopStyle118(root, { agendaStyle: 'pizarra', postItChange: 'encima' });
    expect(attrs.get('data-postit-mechanism')).toBe('gis');
    clearWorkshopStyle118(root);
    expect(attrs.size).toBe(0);
  });
});
