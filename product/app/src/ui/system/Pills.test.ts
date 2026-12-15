// Píldoras de estado y de dinero, indicador de guardado y pie de acción (lote 2: E3, E4, E5, E13).
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

const textScale = vi.hoisted(() => ({ value: 1 }));
vi.mock('react-native', async () => (await import('./testDoubles')).reactNativeDouble);
vi.mock('react-native-reanimated', async () => (await import('./testDoubles')).reanimatedDouble);
vi.mock('lucide-react-native', async () => { const d = await import('./testDoubles'); return d.lucideDouble(d.LUCIDE_NAMES); });
vi.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 24, left: 0, right: 0 }) }));
vi.mock('../kit', () => ({ useReducedMotion: () => false }));
vi.mock('../textScale', () => ({ LARGE_TEXT: 1.5, useTextScale: () => textScale.value }));

import { ActionFooter, footerDetailColor, footerFigureColor, footerMoney, footerStacks } from './ActionFooter';
import { AGENDA_STACK_TEXT, AgendaPersonLine, AgendaRow, agendaLineHeight, agendaModeFits, agendaNeedsWrap, agendaSpoken, MoneyLabel, moneyLook, ORDER_STATES, StatusPill, StatusRow, statusTone, toneColors } from './Pills';
import { SAVE_TEXTS, SaveIndicator, saveIndicatorLook, type SaveState } from './SaveIndicator';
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

  it('el estado va siempre en pizarra, Cancelado incluido: el color queda para dinero y problemas', () => {
    for (const state of ORDER_STATES) expect(statusTone(state), state).toBe('pizarra');
    expect(statusTone('Cancelado')).not.toBe('terracota');
    const listo = draw(createElement(StatusPill, { state: 'Listo' }));
    expect(listo).toContain('"backgroundColor":"#E6EDF3"');
    expect(listo).not.toContain('#E3EFE6');
  });

  it('el dinero es texto con color, con formato $1,040.00; «Sin anticipo» es la única píldora', () => {
    expect(moneyLook({ kind: 'falta', cents: 48000 })).toEqual({ text: 'Falta $480.00', tone: 'ocre', pill: false });
    expect(moneyLook({ kind: 'falta', cents: 104000 }).text).toBe('Falta $1,040.00');
    expect(moneyLook({ kind: 'pagado' })).toEqual({ text: 'Pagado', tone: 'salvia', pill: false });
    expect(moneyLook({ kind: 'sin-anticipo' })).toEqual({ text: 'Sin anticipo', tone: 'ocre', pill: true });
    const falta = draw(createElement(MoneyLabel, { money: { kind: 'falta', cents: 48000 } }));
    expect(falta).toContain('>Falta $480.00</span>');
    expect(falta).toContain('"color":"#755B00"');
    expect(falta).not.toContain('backgroundColor');
    expect(draw(createElement(MoneyLabel, { money: { kind: 'sin-anticipo' } }))).toContain('"backgroundColor":"#FBF0D0"');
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

  it('en Noche usa los semánticos de Noche', () => {
    expect(draw(createElement(StatusPill, { state: 'En camino' }), 'noche')).toContain('"backgroundColor":"#22364A"');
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

  it('la clienta va antes que la modalidad, y la modalidad no lleva «…»: si no cabe se quita entera', () => {
    textScale.value = 1;
    const markup = draw(createElement(AgendaRow, row));
    const who = markup.slice(markup.indexOf('data-testid="agenda-quien"'));
    expect(who.indexOf('Destinataria ficticia')).toBeLessThan(who.indexOf('· Recoge en tienda'));
    // El renglón mide uno de alto y oculta lo que pasa al segundo: ahí cae la modalidad.
    expect(markup).toMatch(/"flexWrap":"wrap"[^}]*"overflow":"hidden"[^}]*"height":18/);
    expect(markup).toMatch(/data-testid="agenda-modalidad"[^>]*"flexShrink":0/);
    expect(markup).toContain('>Sin anticipo<');
  });

  it('si la primera palabra de la clienta no cabe, el renglón parte en lugar de dejarla en menos de una palabra (Astra R2, I)', () => {
    // «Destinataria» mide unos 80 px y al 100 % le quedaban 63.
    expect(agendaNeedsWrap(80, 63)).toBe(true);
    expect(agendaNeedsWrap(80, 9)).toBe(true);
    expect(agendaNeedsWrap(48, 63)).toBe(false);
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

  it('con la primera palabra más ancha que su lugar, la fila dibuja el tercer renglón con la modalidad y el segundo sin la persona (I1)', () => {
    textScale.value = 1;
    const dropped = draw(createElement(AgendaRow, { ...row, measured: { word: 80, room: 63 } }));
    expect(dropped).toContain('data-testid="agenda-quien-abajo"');
    expect(dropped).not.toContain('data-testid="agenda-quien"');
    // Si cabe, todo sigue en dos renglones.
    const kept = draw(createElement(AgendaRow, { ...row, measured: { word: 48, room: 63 } }));
    expect(kept).toContain('data-testid="agenda-quien"');
    expect(kept).not.toContain('agenda-quien-abajo');
  });

  it('mide la primera palabra de la clienta en un texto oculto al lector', () => {
    textScale.value = 1;
    const markup = draw(createElement(AgendaRow, row));
    expect(markup).toMatch(/<div[^>]*aria-hidden="true"[^>]*><span[^>]*>Destinataria<\/span>/);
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
  it('cuatro estados, cada uno con su tono', () => {
    expect(saveIndicatorLook({ kind: 'guardado' })).toMatchObject({ text: 'Guardado', tone: 'salvia', filled: false });
    expect(saveIndicatorLook({ kind: 'sin-conexion', local: 2 })).toMatchObject({ text: 'Sin conexión · 2 solo aquí', tone: 'ocre', filled: true });
    expect(saveIndicatorLook({ kind: 'por-resolver', count: 3 })).toMatchObject({ text: '3 por resolver', tone: 'terracota', filled: true });
  });

  it('con red y registros sin enviar: «Por guardar · N solo aquí» en ocre, nunca «Guardado»', () => {
    expect(saveIndicatorLook({ kind: 'por-guardar', local: 2 })).toMatchObject({ text: 'Por guardar · 2 solo aquí', tone: 'ocre', filled: true });
    const markup = draw(createElement(SaveIndicator, { state: { kind: 'por-guardar', local: 2 }, onPress: () => undefined }));
    expect(markup).toContain('"backgroundColor":"#FBF0D0"');
    expect(markup).not.toContain('>Guardado<');
  });

  it('píldora de 32 con zona táctil de 48 × 48; el texto puede partir en dos renglones', () => {
    const markup = draw(createElement(SaveIndicator, { state: { kind: 'sin-conexion', local: 2 }, onPress: () => undefined }));
    expect(markup).toContain('"minHeight":48,"minWidth":48');
    expect(markup).toContain('"minHeight":32');
    expect(markup).toContain('"flexShrink":1,"minWidth":0');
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
    expect(empty).toMatchObject({ text: 'Sin conexión', icon: 'sin-red', filled: false });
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
    expect(ok).toContain('"color":"#5E6873"');
    expect(ok).not.toContain('backgroundColor');
  });

  it('ocre y terracota llevan relleno; es un botón de 48 que dice a dónde lleva', () => {
    const bad = draw(createElement(SaveIndicator, { state: { kind: 'por-resolver', count: 3 }, onPress: () => undefined }));
    expect(bad).toContain('aria-label="3 por resolver. Abrir Guardado y avisos"');
    expect(bad).toContain('"minHeight":48');
    expect(bad).toContain('"backgroundColor":"#F6E3E0"');
    expect(draw(createElement(SaveIndicator, { state: { kind: 'sin-conexion', local: 2 }, onPress: () => undefined }))).toContain('"backgroundColor":"#FBF0D0"');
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

  it('la cifra toma el color del dinero: «Falta» ocre, «Pagado» salvia, «Total» en tinta', () => {
    textScale.value = 1;
    expect(footerMoney('Falta')).toBe('falta');
    expect(footerMoney('Pagado')).toBe('pagado');
    expect(footerMoney('Total')).toBe('total');
    expect(footerMoney('Total', 'falta')).toBe('falta');
    expect(draw(footer())).toContain('"color":"#755B00"');
    const pagado = draw(createElement(ActionFooter, { label: 'Pagado', figure: '$520.00', action: { label: 'Marcar entregado', onPress: () => undefined } }));
    expect(pagado).toContain('"color":"#2F6B4F"');
    for (const scheme of ['dia', 'noche'] as const) {
      const c = palettes[scheme];
      expect(contrast(footerFigureColor(c, 'falta'), c.surface), scheme).toBeGreaterThanOrEqual(4.5);
      expect(contrast(footerFigureColor(c, 'pagado'), c.surface), scheme).toBeGreaterThanOrEqual(4.5);
      expect(footerFigureColor(c, 'total')).toBe(c.ink);
    }
  });

  it('se apila si la etiqueta del botón no cabe en un renglón junto a la cifra', () => {
    // 360 de pie: quedan 320; resumen 84 + 16 + botón 150 + 40 = 290 cabe; con botón de 190 ya no.
    expect(footerStacks(1, { bar: 360, button: 150, summary: 84 })).toBe(false);
    expect(footerStacks(1, { bar: 360, button: 190, summary: 84 })).toBe(true);
    expect(footerStacks(1, { bar: 360, button: 260, summary: 0 })).toBe(false);
    expect(footerStacks(1, null)).toBe(false);
  });

  it('lote 4 (P-50): un detalle bajo la cifra, «Ganas $640.00» en salvia, que también se oye', () => {
    textScale.value = 1;
    const markup = draw(createElement(ActionFooter, {
      figure: '$1,040.00', detail: 'Ganas $640.00', detailTone: 'salvia', action: { label: 'Ver para enviar', onPress: () => undefined },
    }));
    expect(markup).toContain('aria-label="$1,040.00 Ganas $640.00"');
    // La cifra va arriba (serif 22, en tinta) y el detalle debajo, en 13.
    expect(markup.indexOf('>$1,040.00</span>')).toBeLessThan(markup.indexOf('>Ganas '));
    // P-53 (§2.10; QA #410 R2, M1): la palabra en salvia y en la sans; su importe en Caslon y `figure`.
    expect(markup).toMatch(/"fontSize":13,"lineHeight":18,"color":"#2F6B4F"\}"[^>]*>Ganas <span[^>]*"fontFamily":"LibreCaslonText_400Regular"[^>]*"color":"#1C2630"\}">\$640\.00</);
    const loss = draw(createElement(ActionFooter, { figure: '$360.00', detail: 'Pierdes $40.00', detailTone: 'terracota', action: { label: 'Ver para enviar', onPress: () => undefined } }));
    expect(loss).toMatch(/"color":"#9B2C2C"\}"[^>]*>Pierdes <span[^>]*>\$40\.00</);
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
    expect(markup).toContain('"backgroundColor":"#2E4A63"');
  });
});
