// Píldoras de estado y de dinero, indicador de guardado y pie de acción (lote 2: E3, E4, E5, E13).
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

const textScale = vi.hoisted(() => ({ value: 1 }));
vi.mock('react-native', async () => (await import('./testDoubles')).reactNativeDouble);
vi.mock('react-native-svg', async () => (await import('./testDoubles')).svgDouble);
vi.mock('react-native-reanimated', async () => (await import('./testDoubles')).reanimatedDouble);
vi.mock('lucide-react-native', async () => { const d = await import('./testDoubles'); return d.lucideDouble(d.LUCIDE_NAMES); });
vi.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 24, left: 0, right: 0 }) }));
vi.mock('../kit', () => ({ useReducedMotion: () => false }));
vi.mock('../textScale', () => ({ LARGE_TEXT: 1.5, useTextScale: () => textScale.value, cappedSize: (size: number) => size }));

import { ActionFooter, detailParts, footerDetailColor, footerFigureColor, footerMeasures, footerMoney, footerStacks, footerWordColor } from './ActionFooter';
import { AGENDA_STACK_TEXT, AgendaPersonLine, AgendaRow, agendaLineHeight, agendaModeFits, agendaNeedsWrap, agendaSpoken, hourParts, MoneyLabel, moneyLook, ORDER_STATES, StatusPill, StatusRow, statusTone, toneColors } from './Pills';
import { stateGlyphSize } from './StateGlyph';
import { SAVE_TEXTS, saveGlyphSize, SaveIndicator, saveIndicatorLook, type SaveState } from './SaveIndicator';
import { SystemProvider } from './SystemProvider';
import { readable } from './testDoubles';
import { contrast, palettes } from './tokens';

function draw(node: ReactElement, scheme: 'dia' | 'noche' = 'dia') {
  return readable(renderToStaticMarkup(createElement(SystemProvider, { scheme, reducedMotion: false }, node)));
}

describe('estado y dinero (veredicto §3, regla 1)', () => {
  it('los seis estados del vocabulario de Fable, con su nombre hablado', () => {
    expect(ORDER_STATES).toEqual(['Apartado', 'En preparación', 'Listo', 'En camino', 'Entregado', 'Cancelado']);
    expect(draw(createElement(StatusPill, { state: 'En camino' }))).toContain('aria-label="Estado: En camino"');
  });

  it('P-53 (E1): el estado va siempre en tinta, sin caja, Cancelado incluido: el color queda para dinero y problemas', () => {
    for (const state of ORDER_STATES) expect(statusTone(state), state).toBe('tinta');
    expect(statusTone('Cancelado')).not.toBe('terracota');
    const listo = draw(createElement(StatusPill, { state: 'Listo' }));
    expect(listo).not.toContain('backgroundColor');
    expect(listo).not.toContain('borderRadius');
    expect(listo).toContain('"fontFamily":"PublicSans_600SemiBold","fontSize":13');
    expect(listo).toContain('"color":"#1F2933"');
  });

  it('P-53 (E1): a × 2 el glifo de estado mide 26 y se separa 8 de la palabra (QA #411, m4, P5 y P6)', () => {
    expect(stateGlyphSize(1)).toEqual({ size: 16, gap: 6 });
    expect(stateGlyphSize(2)).toEqual({ size: 26, gap: 8 });
    expect(stateGlyphSize(3)).toEqual({ size: 26, gap: 8 });
    textScale.value = 2;
    const large = draw(createElement(StatusPill, { state: 'Listo' }));
    textScale.value = 1;
    expect(large).toContain('width="26"');
    expect(large).not.toContain('width="16"');
    expect(large).toContain('"gap":8');
  });

  it('P-53 (E1): el círculo se llena por cuartos, lleno en Entregado y punteado en Cancelado; oculto al lector', () => {
    const fills = ORDER_STATES.map((state) => draw(createElement(StatusPill, { state })));
    // Apartado vacío; En preparación, Listo y En camino con su cuarto, medio y tres cuartos.
    expect(fills[0]).not.toContain('<path');
    expect(fills[1]).toContain('d="M8,8 L8,2 A6,6 0 0,1 14,8 Z"');
    expect(fills[2]).toContain('d="M8,8 L8,2 A6,6 0 0,1 8,14 Z"');
    expect(fills[3]).toContain('d="M8,8 L8,2 A6,6 0 1,1 2,8 Z"');
    expect(fills[4]).toMatch(/<circle r="6.5" fill="#1F2933"/);
    expect(fills[5]).toContain('stroke-dasharray="2.4 2.2"');
    for (const markup of fills) expect(markup).toMatch(/<svg[^>]*aria-hidden="true"/);
  });

  it('P-53 (ronda 9, 1A): el color va en la palabra, nunca en la cifra; «Sin anticipo» es texto ocre sin caja', () => {
    expect(moneyLook({ kind: 'falta', cents: 48000 })).toEqual({ text: 'Falta $480.00', tone: 'ocre', word: 'Falta', figure: '$480.00' });
    expect(moneyLook({ kind: 'falta', cents: 104000 }).text).toBe('Falta $1,040.00');
    expect(moneyLook({ kind: 'pagado' })).toEqual({ text: 'Pagado', tone: 'salvia', word: 'Pagado', figure: null });
    expect(moneyLook({ kind: 'sin-anticipo' })).toEqual({ text: 'Sin anticipo', tone: 'ocre', word: 'Sin anticipo', figure: null });
    const falta = draw(createElement(MoneyLabel, { money: { kind: 'falta', cents: 48000 } }));
    expect(falta).toContain('aria-label="Falta $480.00"');
    expect(falta).toMatch(/"color":"#755B00"[^>]*>Falta<span[^>]*"fontFamily":"PublicSans_600SemiBold"[^>]*"fontVariant":\["tabular-nums"\][^>]*"color":"#1F2933"[^>]*> \$480.00<\/span>/);
    expect(falta).not.toContain('backgroundColor');
    const sinAnticipo = draw(createElement(MoneyLabel, { money: { kind: 'sin-anticipo' } }));
    expect(sinAnticipo).not.toContain('backgroundColor');
    expect(sinAnticipo).toContain('"fontFamily":"PublicSans_500Medium"');
    expect(sinAnticipo).toContain('"color":"#755B00"');
  });

  it('ronda 9, ajuste 1: las cifras de la hora van en Caslon tabular y «a. m.» o «Sin hora» en la sans', () => {
    expect(hourParts('11:20 a. m.')).toEqual([['11:20', true], [' a. m.', false]]);
    expect(hourParts('9:00 p. m.')).toEqual([['9:00', true], [' p. m.', false]]);
    expect(hourParts('Sin hora')).toEqual([['Sin hora', false]]);
    // Un punto suelto no es cifra, aunque empiece un tramo (QA #411, m4, P14).
    expect(hourParts('. m.')).toEqual([['.', false], [' m.', false]]);
    // Las cifras de la hora se dibujan en Caslon tabular; «a. m.» en la sans (condición 1 de la ronda 9; m4, P12).
    const timed = draw(createElement(AgendaRow, { hour: '11:20 a. m.', name: 'Ramo', state: 'Apartado', money: { kind: 'pagado' }, client: 'Clienta' }));
    expect(timed).toMatch(/"fontVariant":\["tabular-nums"\],"fontFamily":"PublicSans_600SemiBold"\}"[^>]*>11:20</);
    expect(timed).toMatch(/"fontFamily":"PublicSans_400Regular"\}"[^>]*> a\. m\.</);
    // Como el prototipo de la ronda 9: «Sin hora» en Libre Franklin 400, no en seminegrita.
    const markup = draw(createElement(AgendaRow, { hour: 'Sin hora', name: 'Ramo', state: 'Apartado', money: { kind: 'pagado' }, client: 'Clienta' }));
    expect(markup).toMatch(/"fontFamily":"PublicSans_400Regular"\}"[^>]*>Sin hora</);
  });

  it('ningún estado es dinero: «Falta anticipo» y «Pagado» no son estados', () => {
    expect(ORDER_STATES as readonly string[]).not.toContain('Falta anticipo');
    expect(ORDER_STATES as readonly string[]).not.toContain('Pagado');
  });

  it('cada tono lee a 4.5:1 en Día y en Noche', () => {
    for (const scheme of ['dia', 'noche'] as const) {
      for (const tone of ['pizarra', 'salvia', 'ocre', 'terracota', 'neutro'] as const) {
        const { text, back } = toneColors(palettes[scheme], tone);
        expect(contrast(text, back), `${scheme} ${tone}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('en Noche el estado va en la tinta de Noche, y cada palabra de dinero y estado lee a 4.5:1 sobre el fondo', () => {
    expect(draw(createElement(StatusPill, { state: 'En camino' }), 'noche')).toContain('"color":"#F2ECE1"');
    for (const scheme of ['dia', 'noche'] as const) {
      const c = palettes[scheme];
      for (const tone of ['tinta', 'salvia', 'ocre', 'terracota'] as const) {
        for (const back of [c.bg, c.surface]) expect(contrast(toneColors(c, tone).text, back), `${scheme} ${tone}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('la fila de estado sustituye al riel: «Estado», la píldora y un chevrón, 56 de alto con línea inferior', () => {
    const row = draw(createElement(StatusRow, { state: 'En camino', onPress: () => undefined }));
    expect(row).toContain('aria-label="Estado: En camino. Cambiar estado"');
    expect(row).toContain('"minHeight":56');
    expect(row).toContain('"borderBottomWidth":1');
    expect(row).toContain('data-icon="ChevronRight"');
    expect(row).not.toMatch(/"borderWidth"/);
  });
});

describe('fila de agenda (Fable R2, ajuste 1)', () => {
  const row = { hour: 'Sin hora', name: 'Ramo Atardecer', state: 'Apartado' as const, money: { kind: 'falta' as const, cents: 52000 },
    client: 'Destinataria ficticia', mode: 'Recoge en tienda', noDeposit: true };

  // Fable por delegación (15 dic, noche): «modalidad · nombre», el orden de la especificación y del prototipo.
  it('la modalidad va antes que la clienta, sin «…»: si las dos no caben, la modalidad se quita entera y el nombre se queda', () => {
    textScale.value = 1;
    const markup = draw(createElement(AgendaRow, row));
    const who = markup.slice(markup.indexOf('data-testid="agenda-quien"'));
    expect(who).toMatch(/data-testid="agenda-modalidad"[^>]*>Recoge en tienda · <\/span><span data-testid="agenda-clienta"[^>]*>Destinataria ficticia</);
    expect(markup).toMatch(/"flexWrap":"wrap"[^}]*"overflow":"hidden"[^}]*"height":18/);
    expect(markup).toContain('>Sin anticipo<');
    // Caso negativo: medido, «Recoge en tienda · Destinataria ficticia» no cabe y la clienta sí: sale sin modalidad.
    const tight = draw(createElement(AgendaRow, { ...row, measured: { name: 60, room: 100, said: 180 } }));
    expect(tight).not.toContain('data-testid="agenda-modalidad"');
    expect(tight).toContain('>Destinataria ficticia<');
    expect(tight).not.toContain('…');
  });

  it('si el nombre completo de la clienta no cabe, la persona baja; nunca «Destinataria…» (P-53, §2.2; QA #411, M1)', () => {
    // Sin cajas, a «Destinataria ficticia» (unos 128 px) al 100 % le quedan unos 100: baja aunque su primera palabra cabe.
    expect(agendaNeedsWrap(128, 100)).toBe(true);
    expect(agendaNeedsWrap(80, 9)).toBe(true);
    // «Sofía ficticia» cabe junto a «Apartado»: se queda en el segundo renglón.
    expect(agendaNeedsWrap(88, 100)).toBe(false);
    expect(agendaNeedsWrap(100, 100)).toBe(false);
    // Sin medir todavía no cambia nada.
    expect(agendaNeedsWrap(0, 63)).toBe(false);
    expect(agendaNeedsWrap(80, 0)).toBe(false);
  });

  it('si la primera palabra no cabe, la persona baja a un tercer renglón con su modalidad, un renglón y «…» al final (Fable)', () => {
    const markup = draw(createElement(AgendaPersonLine, { client: 'Destinataria ficticia', mode: 'Envío' }));
    expect(markup).toContain('data-testid="agenda-quien-abajo"');
    // La modalidad vuelve, delante del nombre, en el mismo renglón de estilo meta.
    expect(markup).toMatch(/data-number-of-lines="1"[^>]*>.*Envío · .*Destinataria ficticia/);
    expect(markup.indexOf('Envío · ')).toBeLessThan(markup.indexOf('Destinataria'));
    // Sin modalidad, solo la persona.
    expect(draw(createElement(AgendaPersonLine, { client: 'Destinataria ficticia' }))).not.toContain(' · ');
  });

  it('en el tercer renglón la modalidad cede otra vez antes que el nombre (110 %: «Recoge en tienda · Destinataria ficticia»)', () => {
    expect(agendaModeFits(240, 250)).toBe(true);
    expect(agendaModeFits(270, 250)).toBe(false);
    expect(agendaModeFits(0, 250)).toBe(true);
    expect(agendaModeFits(270, 0)).toBe(true);
  });

  it('con el nombre completo más ancho que su lugar, la fila dibuja el tercer renglón con la modalidad y el segundo sin la persona (I1)', () => {
    textScale.value = 1;
    const dropped = draw(createElement(AgendaRow, { ...row, measured: { name: 128, room: 100 } }));
    expect(dropped).toContain('data-testid="agenda-quien-abajo"');
    expect(dropped).not.toContain('data-testid="agenda-quien"');
    // Si cabe, todo sigue en dos renglones.
    const kept = draw(createElement(AgendaRow, { ...row, measured: { name: 88, room: 100 } }));
    expect(kept).toContain('data-testid="agenda-quien"');
    expect(kept).not.toContain('agenda-quien-abajo');
  });

  it('mide el nombre completo de la clienta, no su primera palabra, en un texto oculto al lector', () => {
    textScale.value = 1;
    const markup = draw(createElement(AgendaRow, row));
    expect(markup).toMatch(/<div[^>]*aria-hidden="true"[^>]*><span[^>]*>Destinataria ficticia<\/span>/);
    expect(markup).not.toMatch(/aria-hidden="true"[^>]*><span[^>]*>Destinataria<\/span>/);
  });

  it('el lector dice todo, también lo que la pantalla quitó', () => {
    expect(agendaSpoken(row)).toBe('Sin hora. Ramo Atardecer. Estado: Apartado. Falta $520.00. Sin anticipo. Destinataria ficticia. Recoge en tienda');
  });

  it('se apila desde 115 %: al 140 % la clienta ya no queda en 9 px (Astra R2, I); el renglón crece con el texto', () => {
    expect(AGENDA_STACK_TEXT).toBe(1.15);
    expect(agendaLineHeight(1)).toBe(18);
    expect(agendaLineHeight(1.1)).toBe(20);
    for (const scale of [1.15, 1.4, 1.45]) {
      textScale.value = scale;
      const markup = draw(createElement(AgendaRow, row));
      expect(markup, String(scale)).toMatch(/"overflow":"visible"/);
    }
    textScale.value = 1.1;
    expect(draw(createElement(AgendaRow, row))).toMatch(/"overflow":"hidden"[^}]*"height":20/);
    textScale.value = 1;
  });

  it('al 200 % no oculta nada: el renglón crece', () => {
    textScale.value = 2;
    const markup = draw(createElement(AgendaRow, row));
    textScale.value = 1;
    const who = markup.slice(markup.indexOf('data-testid="agenda-quien"'));
    expect(who.slice(0, who.indexOf('>'))).toMatch(/"height":"auto"/);
    expect(who.slice(0, who.indexOf('>'))).toMatch(/"overflow":"visible"/);
    expect(markup).not.toMatch(/numberOfLines|text-overflow/);
  });
});

describe('indicador de guardado (veredicto §3, regla 3)', () => {
  it('P-53 (D1): cada estado con su tono, su peso y su glifo de trazo, ninguno con fondo', () => {
    expect(saveIndicatorLook({ kind: 'guardado' })).toMatchObject({ text: 'Guardado', tone: 'salvia', weight: 400, icon: 'check' });
    expect(saveIndicatorLook({ kind: 'sin-conexion', local: 2 })).toMatchObject({ text: 'Sin conexión · 2 solo aquí', tone: 'ocre', weight: 500, icon: 'sin-red' });
    expect(saveIndicatorLook({ kind: 'por-resolver', count: 3 })).toMatchObject({ text: '3 por resolver', tone: 'terracota', weight: 600, icon: 'resolver' });
    expect(saveIndicatorLook({ kind: 'por-resolver', count: 3, offline: true })).toMatchObject({ tone: 'terracota', weight: 600, icon: 'sin-red' });
  });

  it('con red y registros sin enviar: «Por guardar · N solo aquí» en ocre, nunca «Guardado»', () => {
    expect(saveIndicatorLook({ kind: 'por-guardar', local: 2 })).toMatchObject({ text: 'Por guardar · 2 solo aquí', tone: 'ocre', weight: 500, icon: 'subir' });
    const markup = draw(createElement(SaveIndicator, { state: { kind: 'por-guardar', local: 2 }, onPress: () => undefined }));
    expect(markup).toContain('data-icon="ArrowUp"');
    expect(markup).toContain('"fontFamily":"PublicSans_500Medium","fontSize":13,"lineHeight":18,"flexShrink":1,"minWidth":0,"color":"#755B00"');
    expect(markup).not.toContain('backgroundColor');
    expect(markup).not.toContain('>Guardado<');
  });

  it('P-53 (D1): sin cápsula ni punto; glifo y texto a 7, zona táctil de 48 × 48; el texto puede partir en dos renglones', () => {
    const markup = draw(createElement(SaveIndicator, { state: { kind: 'sin-conexion', local: 2 }, onPress: () => undefined }));
    expect(markup).toContain('"minHeight":48,"minWidth":48');
    expect(markup).not.toContain('"minHeight":32');
    expect(markup).not.toContain('borderRadius');
    expect(markup).toContain('"gap":7');
    expect(markup).toContain('"flexShrink":1,"minWidth":0');
  });

  it('a × 2 el glifo del guardado mide 24, va arriba y no se encoge (QA #411, m2)', () => {
    expect(saveGlyphSize(1)).toEqual({ size: 16, top: false });
    expect(saveGlyphSize(1.5)).toEqual({ size: 20, top: true });
    expect(saveGlyphSize(2)).toEqual({ size: 24, top: true });
    expect(saveGlyphSize(3)).toEqual({ size: 24, top: true });
    const state = { kind: 'por-resolver', count: 3, offline: true } as const;
    textScale.value = 1;
    const small = draw(createElement(SaveIndicator, { state, onPress: () => undefined }));
    expect(small).toContain('data-size="16"');
    expect(small).not.toContain('data-size="18"');
    expect(small).toContain('"flexShrink":0');
    textScale.value = 2;
    const large = draw(createElement(SaveIndicator, { state, onPress: () => undefined }));
    expect(large).toContain('data-size="24"');
    expect(large).toContain('"alignItems":"flex-start"');
    expect(large).toContain('"flexShrink":0,"marginTop":4');
    textScale.value = 1;
  });

  it('sin red nunca dice «Guardado»: con algo pendiente, «Sin conexión · N solo aquí»; sin nada, «Sin conexión» (Fable, J)', () => {
    for (const local of [1, 2, 12]) expect(saveIndicatorLook({ kind: 'sin-conexion', local }).text).not.toBe('Guardado');
    expect(saveIndicatorLook({ kind: 'sin-conexion', local: 0 }).text).toBe('Sin conexión');
    expect(saveIndicatorLook({ kind: 'por-resolver', count: 3, offline: true }).text).not.toBe('Guardado');
  });

  it('una sola implementación (#402): la fila de la app y el indicador del sistema dicen lo mismo en cada combinación', async () => {
    const { saveStateOf, saveStatus } = await import('../saveStatus');
    const states = [null, 'synced', 'offline', 'backoff', 'needs_password', 'revoked', 'update_required'] as const;
    for (const linked of [true, false]) for (const state of states) for (const pending of [0, 2]) for (const notices of [0, 1])
      for (const recovered of [0, 1]) for (const online of [true, false, undefined]) {
        const input = { linked, state, revoked: null, pending, notices, recovered, online };
        const look = saveIndicatorLook(saveStateOf(input));
        expect(look.text).toBe(saveStatus(input).label);
        expect(SAVE_TEXTS.some((pattern) => pattern.test(look.text))).toBe(true);
        // La palomita solo va con «Guardado».
        expect(look.icon === 'check').toBe(look.text === 'Guardado');
      }
  });

  it('una sola lista cerrada de textos (Fable R2, ajuste 4): cada estado dice uno de los seis moldes', () => {
    const states: SaveState[] = [
      { kind: 'guardado' }, { kind: 'por-guardar', local: 2 }, { kind: 'por-guardar', local: 2, retrying: true },
      { kind: 'sin-conexion', local: 2 }, { kind: 'sin-conexion', local: 0 }, { kind: 'por-resolver', count: 3 },
      { kind: 'por-resolver', count: 3, offline: true }, { kind: 'comprobando' }, { kind: 'sin-cuenta' },
    ];
    const texts = states.map((state) => saveIndicatorLook(state).text);
    for (const text of texts) expect(SAVE_TEXTS.some((mold) => mold.test(text)), text).toBe(true);
    expect(texts).toEqual(['Guardado', 'Por guardar · 2 solo aquí', 'Por guardar · 2 solo aquí', 'Sin conexión · 2 solo aquí', 'Sin conexión',
      '3 por resolver', 'Sin conexión · 3 por resolver', 'Comprobando…', 'Solo en este teléfono']);
    // Los que la app emitía fuera de la lista ya no caben en ningún molde.
    for (const old of ['Reintentando · 2 por enviar', 'Sin conexión · 2 solo en este teléfono', 'Sin conexión · 0 solo aquí', 'Guardado solo aquí']) {
      expect(SAVE_TEXTS.some((mold) => mold.test(old)), old).toBe(false);
    }
  });

  it('sin red y sin pendientes: nube tachada, sin palomita, y su detalle; al primer cambio, «Sin conexión · 1 solo aquí» (Fable, J)', () => {
    const empty = saveIndicatorLook({ kind: 'sin-conexion', local: 0 });
    expect(empty).toMatchObject({ text: 'Sin conexión', icon: 'sin-red', tone: 'neutro', weight: 400 });
    expect(empty.detail).toBe('Todo lo anterior ya está en la cuenta. Lo nuevo se guardará en este teléfono hasta que vuelva la red.');
    const markup = draw(createElement(SaveIndicator, { state: { kind: 'sin-conexion', local: 0 }, onPress: () => undefined }));
    expect(markup).toContain('data-icon="CloudOff"');
    expect(markup).not.toContain('data-icon="Check"');
    expect(markup).not.toContain('>Guardado<');
    expect(saveIndicatorLook({ kind: 'sin-conexion', local: 1 }).text).toBe('Sin conexión · 1 solo aquí');
    // La palomita es solo de «Guardado».
    const states: SaveState[] = [{ kind: 'por-guardar', local: 1 }, { kind: 'sin-conexion', local: 0 }, { kind: 'sin-conexion', local: 1 }, { kind: 'por-resolver', count: 1 }, { kind: 'comprobando' }, { kind: 'sin-cuenta' }];
    for (const state of states) expect(saveIndicatorLook(state).icon, state.kind).not.toBe('check');
  });

  it('«Comprobando…» y «Solo en este teléfono» van quietos: sin relleno ni palomita', () => {
    for (const state of [{ kind: 'comprobando' }, { kind: 'sin-cuenta' }] as const) {
      const markup = draw(createElement(SaveIndicator, { state, onPress: () => undefined }));
      expect(markup).not.toContain('backgroundColor');
      expect(markup).not.toContain('data-icon="Check"');
    }
  });

  it('«Guardado» es palomita salvia y texto meta, sin relleno', () => {
    const ok = draw(createElement(SaveIndicator, { state: { kind: 'guardado' }, onPress: () => undefined }));
    expect(ok).toContain('data-icon="Check"');
    expect(ok).toContain('data-color="#2F6B4F"');
    expect(ok).toContain('"color":"#56616C"');
    expect(ok).not.toContain('backgroundColor');
  });

  it('P-53 (D1): «N por resolver» es triángulo y texto terracota 600, sin relleno; es un botón de 48 que dice a dónde lleva', () => {
    const bad = draw(createElement(SaveIndicator, { state: { kind: 'por-resolver', count: 3 }, onPress: () => undefined }));
    expect(bad).toContain('aria-label="3 por resolver. Abrir Guardado"');
    expect(bad).toContain('"minHeight":48');
    expect(bad).toContain('data-icon="TriangleAlert"');
    expect(bad).toContain('"fontFamily":"PublicSans_600SemiBold"');
    expect(bad).toContain('"color":"#9B2C2C"');
    expect(bad).not.toContain('backgroundColor');
    expect(draw(createElement(SaveIndicator, { state: { kind: 'sin-conexion', local: 2 }, onPress: () => undefined }))).not.toContain('backgroundColor');
  });

  it('P-53 (D1): ningún glifo del indicador es un círculo (los círculos son del estado del pedido)', () => {
    const states: SaveState[] = [{ kind: 'guardado' }, { kind: 'por-guardar', local: 1 }, { kind: 'sin-conexion', local: 0 }, { kind: 'sin-conexion', local: 1 },
      { kind: 'por-resolver', count: 1 }, { kind: 'por-resolver', count: 1, offline: true }, { kind: 'comprobando' }, { kind: 'sin-cuenta' }];
    for (const state of states) {
      const markup = draw(createElement(SaveIndicator, { state, onPress: () => undefined }));
      expect(markup, state.kind).not.toMatch(/data-icon="Circle/);
    }
  });
});

describe('pie de acción', () => {
  const footer = () => createElement(ActionFooter, { label: 'Falta', figure: '$480.00', action: { label: 'Cobrar', onPress: () => undefined } });

  it('superficie con línea superior, 72 de alto más el área segura y un solo botón lleno', () => {
    textScale.value = 1;
    const markup = draw(footer());
    expect(markup).toContain('"minHeight":72');
    expect(markup).toContain('"borderTopWidth":1');
    expect(markup).toContain('"paddingBottom":36');
    expect(markup).toContain('aria-label="Falta $480.00"');
    expect(markup.match(/role="button"/g)).toHaveLength(1);
    expect(markup).toContain('"flexDirection":"row"');
  });

  it('al 200 % apila la cifra arriba del botón', () => {
    expect(footerStacks(1)).toBe(false);
    expect(footerStacks(2)).toBe(true);
    textScale.value = 2;
    const markup = draw(footer());
    expect(markup).toContain('"flexDirection":"column"');
    textScale.value = 1;
  });

  it('al 200 % no dibuja la medición invisible que se salía de la pantalla; abajo sí, también si apila por ancho', () => {
    expect(footerMeasures(1)).toBe(true);
    expect(footerMeasures(1.49)).toBe(true);
    expect(footerMeasures(1.5)).toBe(false);
    expect(footerMeasures(2)).toBe(false);
    // Apilar por ancho a 100 % no quita la medición: solo el 200 % la omite.
    expect(footerStacks(1, { bar: 360, button: 190, summary: 84 })).toBe(true);
    expect(footerMeasures(1)).toBe(true);
    textScale.value = 1;
    const measured = draw(footer());
    textScale.value = 2;
    const large = draw(footer());
    textScale.value = 1;
    expect(measured).toContain('data-pointer-events="none"');
    expect(measured).toContain('"position":"absolute"');
    expect(large).not.toContain('data-pointer-events="none"');
    expect(large).not.toContain('"position":"absolute"');
    // La etiqueta se dibuja una sola vez: el botón, no su copia invisible.
    expect(large.match(/>Cobrar</g)).toHaveLength(1);
  });

  it('P-53 (ronda 9, 1A): la palabra toma el color del dinero («Falta» ocre, «Pagado» salvia) y la cifra va en `figure`', () => {
    textScale.value = 1;
    expect(footerMoney('Falta')).toBe('falta');
    expect(footerMoney('Pagado')).toBe('pagado');
    expect(footerMoney('Total')).toBe('total');
    expect(footerMoney('Total', 'falta')).toBe('falta');
    expect(draw(footer())).toMatch(/"color":"#755B00"\}">Falta</);
    // «Falta» en 600 y «Total» en meta 500, no en tinta (QA #411, m4, F2 y F5).
    expect(draw(footer())).toMatch(/"fontFamily":"PublicSans_600SemiBold"[^>]*"color":"#755B00"\}">Falta</);
    const total = draw(createElement(ActionFooter, { label: 'Total', figure: '$480.00', action: { label: 'Cobrar', onPress: () => undefined } }));
    expect(total).toMatch(new RegExp(`"fontFamily":"PublicSans_500Medium"[^>]*"color":"${palettes.dia.meta}"\\}">Total<`));
    expect(footerWordColor(palettes.dia, 'total')).toBe(palettes.dia.meta);
    expect(footerWordColor(palettes.dia, 'total')).not.toBe(palettes.dia.ink);
    expect(draw(footer())).toMatch(/"color":"#1F2933"\}"[^>]*>\$480.00</);
    const pagado = draw(createElement(ActionFooter, { label: 'Pagado', figure: '$520.00', action: { label: 'Marcar entregado', onPress: () => undefined } }));
    expect(pagado).toMatch(/"color":"#2F6B4F"\}">Pagado</);
    for (const scheme of ['dia', 'noche'] as const) {
      const c = palettes[scheme];
      for (const kind of ['falta', 'pagado', 'total'] as const) {
        expect(footerFigureColor(c, kind)).toBe(c.figure);
        expect(contrast(footerWordColor(c, kind), c.surface), `${scheme} ${kind}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('se apila si la etiqueta del botón no cabe en un renglón junto a la cifra', () => {
    // 360 de pie: quedan 320; resumen 84 + 16 + botón 150 + 40 = 290 cabe; con botón de 190 ya no.
    expect(footerStacks(1, { bar: 360, button: 150, summary: 84 })).toBe(false);
    expect(footerStacks(1, { bar: 360, button: 190, summary: 84 })).toBe(true);
    expect(footerStacks(1, { bar: 360, button: 260, summary: 0 })).toBe(false);
    expect(footerStacks(1, null)).toBe(false);
  });

  it('lote 4 (P-50) con P-53 (1A): bajo la cifra, «Ganas» en salvia y «$640.00» en Caslon tabular; se oye entero', () => {
    textScale.value = 1;
    const markup = draw(createElement(ActionFooter, {
      figure: '$1,040.00', detail: 'Ganas $640.00', detailTone: 'salvia', action: { label: 'Ver para enviar', onPress: () => undefined },
    }));
    expect(markup).toContain('aria-label="$1,040.00 Ganas $640.00"');
    // La cifra va arriba (serif 22) y el detalle debajo, en 13: la palabra en su tono y la cifra en `figure`.
    expect(markup.indexOf('>$1,040.00</span>')).toBeLessThan(markup.indexOf('>Ganas<'));
    expect(markup).toMatch(/"fontSize":13,"lineHeight":18,"color":"#2F6B4F"\}"[^>]*>Ganas<span[^>]*"fontFamily":"PublicSans_600SemiBold"[^>]*"color":"#1F2933"\}"[^>]*> \$640\.00</);
    const loss = draw(createElement(ActionFooter, { figure: '$360.00', detail: 'Pierdes $40.00', detailTone: 'terracota', action: { label: 'Ver para enviar', onPress: () => undefined } }));
    expect(loss).toMatch(/"color":"#9B2C2C"\}"[^>]*>Pierdes<span[^>]*> \$40\.00</);
    // El texto no cambia: palabra + separador + cifra; sin cifra, todo es palabra.
    expect(detailParts('Anticipo $520.00')).toEqual({ word: 'Anticipo', figure: ' $520.00' });
    expect(detailParts('Sin anticipo')).toEqual({ word: 'Sin anticipo', figure: '' });
    const plain = draw(createElement(ActionFooter, { figure: '$1.00', detail: 'Sin anticipo', action: { label: 'Ver', onPress: () => undefined } }));
    expect(plain).toMatch(/>Sin anticipo<\/span>/);
    // Caso negativo: sin detalle no aparece ningún renglón vacío.
    expect(draw(footer())).not.toContain('pie-detalle');
    for (const scheme of ['dia', 'noche'] as const) {
      const c = palettes[scheme];
      for (const tone of ['salvia', 'terracota', 'meta'] as const) {
        expect(contrast(footerDetailColor(c, tone), c.surface), `${scheme} ${tone}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('el botón del pie siempre es primario, aunque se pida otro nivel', () => {
    const markup = draw(createElement(ActionFooter, { action: { label: 'Cobrar', level: 'terciario', onPress: () => undefined } }));
    expect(markup).toContain('"backgroundColor":"#31597D"');
  });
});
