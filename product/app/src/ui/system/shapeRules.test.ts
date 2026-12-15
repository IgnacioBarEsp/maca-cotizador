// P-53 · pruebas de forma del delta §5 (ronda 9), sobre los componentes del sistema base:
// 1. Ninguna tarjeta, fila ni campo lleva sombra: la sombra es solo de lo que flota (hoja, barra, pie, botón lleno y
//    flotante, aviso). El anillo de foco de un campo (`0 0 0 3px`) no es sombra.
// 2. Toda cifra de dinero que dibuja el sistema va en `figure`, en Día y en Noche (1A: el color va en la palabra).
// 3. Una cifra dentro de un texto no cambia de familia: dentro de un texto en sans, solo un importe o las cifras de una
//    hora pasan a Caslon; «Al 69 %», «4 tallos» o las horas de un turno siguen en la letra de su texto.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('react-native', async () => (await import('./testDoubles')).reactNativeDouble);
vi.mock('react-native-reanimated', async () => (await import('./testDoubles')).reanimatedDouble);
vi.mock('react-native-svg', async () => (await import('./testDoubles')).svgDouble);
vi.mock('lucide-react-native', async () => { const d = await import('./testDoubles'); return d.lucideDouble(d.LUCIDE_NAMES); });
vi.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
vi.mock('../kit', () => ({ useReducedMotion: () => false }));
vi.mock('../textScale', () => ({ LARGE_TEXT: 1.5, useTextScale: () => 1, cappedSize: (size: number) => size, pixelsOf: (size: number) => size }));

import { ActionFooter } from './ActionFooter';
import { Chip } from './Chips';
import { ListRow } from './ListRow';
import { AgendaRow, MoneyLabel } from './Pills';
import { Stepper } from './Stepper';
import { Surface } from './Surface';
import { SystemProvider } from './SystemProvider';
import { SystemField } from './TextField';
import { readable } from './testDoubles';
import { palettes, type Scheme } from './tokens';

const noop = () => undefined;
const draw = (node: ReactElement, scheme: Scheme = 'dia') =>
  readable(renderToStaticMarkup(createElement(SystemProvider, { scheme, reducedMotion: false }, node)));

/** Cada `<span>` con su estilo, su texto propio y si va dentro de otro texto. */
export function spans(markup: string): Array<{ style: Record<string, unknown>; text: string; nested: boolean }> {
  const found: Array<{ style: Record<string, unknown>; text: string; nested: boolean }> = [];
  let depth = 0;
  for (const match of markup.matchAll(/<span\b([^>]*)>([^<]*)|<\/span>/g)) {
    if (match[0] === '</span>') { depth -= 1; continue; }
    const style = /data-style="(\{.*?\})"(?: |$)/.exec(match[1] ?? '')?.[1];
    found.push({ style: style ? JSON.parse(style) as Record<string, unknown> : {}, text: match[2] ?? '', nested: depth > 0 });
    depth += 1;
  }
  return found;
}

const AMOUNT = /\$\s?[\d,]+\.\d{2}/;
const CASLON = 'LibreCaslonText_400Regular';

// Lo que no flota: tarjetas, filas, campos, chips, selector, estado y dinero.
const CONTENT = (scheme: Scheme) => [
  draw(createElement(Surface, null, 'x'), scheme),
  draw(createElement(ListRow, { title: 'Ana López', meta: 'Entrega hoy', value: '$480.00', onPress: noop }), scheme),
  draw(createElement(SystemField, { label: 'Importe', value: '480.00', onChangeText: noop, prefix: '$' }), scheme),
  draw(createElement(Chip, { role: 'radio', label: 'Al 69 %', detail: '$720.00', selected: true, onPress: noop }), scheme),
  draw(createElement(Stepper, { value: 3, onChange: noop, label: 'Tallos', unit: 'tallos' }), scheme),
  draw(createElement(AgendaRow, { hour: '11:20 a. m.', name: 'Ramo Luna', state: 'En camino', money: { kind: 'falta', cents: 48000 }, client: 'Clienta', mode: 'Envío' }), scheme),
];

describe('P-53 · pruebas de forma del delta §5', () => {
  it('ninguna tarjeta, fila ni campo lleva sombra (caso negativo: el detector ve una sombra y deja pasar el anillo de foco)', () => {
    for (const scheme of ['dia', 'noche'] as const) {
      for (const markup of CONTENT(scheme)) expect(markup, scheme).not.toMatch(/shadow(Color|Offset|Opacity|Radius)|elevation|boxShadow/i);
    }
    // En el código: solo lo que flota escribe sombra; un campo solo puede pintar su anillo de foco.
    const FLOATING = new Set(['ActionFooter.tsx', 'BottomSheet.tsx', 'Button.tsx', 'ConfirmSheet.tsx', 'Fab.tsx', 'NavBar.tsx', 'Toast.tsx', 'Vitrina.tsx']);
    const here = __dirname;
    // La única excepción del contenido: la foto del ramo lleva la sombra baja (5B, §2.10), solo con `liftLeading`.
    const PHOTO = "liftLeading && [styles.lifted, floatShadow(scheme, 'baja')]";
    const code = (name: string) => readFileSync(join(here, name), 'utf8').replace(name === 'ListRow.tsx' ? PHOTO : '\0', '');
    const wrong = readdirSync(here).filter((name) => name.endsWith('.tsx') && !FLOATING.has(name)).filter((name) => shadowsIn(code(name)));
    expect(wrong).toEqual([]);
    expect(readFileSync(join(here, 'ListRow.tsx'), 'utf8')).toContain(PHOTO);
    const lifted = draw(createElement(ListRow, { title: 'Ramo Luna', meta: 'Para: Ana', leading: 'foto', liftLeading: true, onPress: noop }), 'dia');
    expect(lifted.match(/boxShadow/g)).toHaveLength(1);
    expect(lifted).toMatch(/data-testid="fila-foto"[^>]*boxShadow/);
    expect(shadowsIn("const card = { shadowColor: '#000', elevation: 4 };")).toBe(true);
    expect(shadowsIn('const card = { boxShadow: `0 2px 4px rgba(0, 0, 0, 0.1)` };')).toBe(true);
    expect(shadowsIn('const halo = { boxShadow: `0 0 0 3px ${look.halo}` };')).toBe(false);
  });

  it('toda cifra de dinero que dibuja el sistema va en `figure`, en Día y en Noche', () => {
    for (const scheme of ['dia', 'noche'] as const) {
      const figure = palettes[scheme].figure;
      const markups = [
        draw(createElement(MoneyLabel, { money: { kind: 'falta', cents: 48000 } }), scheme),
        draw(createElement(ListRow, { title: 'Ramo', value: '$480.00' }), scheme),
        draw(createElement(Chip, { role: 'radio', label: 'Al 69 %', detail: '$720.00', selected: false, onPress: noop }), scheme),
        draw(createElement(ActionFooter, { label: 'Falta', figure: '$480.00', action: { label: 'Cobrar', onPress: noop } }), scheme),
        draw(createElement(ActionFooter, { figure: '$1,040.00', detail: 'Ganas $640.00', detailTone: 'salvia', action: { label: 'Ver', onPress: noop } }), scheme),
        draw(createElement(AgendaRow, { hour: 'Sin hora', name: 'Ramo', state: 'Apartado', money: { kind: 'falta', cents: 52000 }, client: 'Clienta' }), scheme),
        // §2.10, también el chico (QA R2 del #411, M1): la meta de una fila y la pista de un campo.
        draw(createElement(ListRow, { title: 'Rosa', meta: ['$9.00 el tallo', '4 tallos · $100.00'] }), scheme),
        draw(createElement(SystemField, { label: 'Importe', value: '480.00', onChangeText: noop, prefix: '$', hint: 'Quedará saldo $0.00' }), scheme),
      ];
      let seen = 0;
      for (const markup of markups) {
        // Lo que solo se mide (oculto al lector) no cuenta: es la etiqueta del botón para decidir si el pie se apila.
        const shown = markup.replace(/<div aria-hidden="true"[^>]*>[\s\S]*?<\/div>/g, '');
        for (const span of spans(shown).filter((s) => AMOUNT.test(s.text))) {
          seen += 1;
          expect(span.style.color, `${scheme}: ${span.text}`).toBe(figure);
          expect(span.style.fontFamily, `${scheme}: ${span.text}`).toBe(CASLON);
        }
      }
      expect(seen, scheme).toBeGreaterThanOrEqual(9);
      // 1A: la palabra lleva el color y la cifra nunca: «Quedará saldo» en salvia, su «$0.00» en `figure`.
      const hint = spans(markups[markups.length - 1]!);
      expect(hint.find((s) => s.text === 'Quedará saldo')?.style.color, scheme).toBe(palettes[scheme].salvia);
      expect(hint.find((s) => s.text === '$0.00')?.style.color, scheme).toBe(figure);
      // Caso negativo: el resto del renglón no pasa a Caslon ni a `figure`.
      const meta = spans(markups[markups.length - 2]!).find((s) => s.text.startsWith('4 tallos'));
      expect(meta?.style.fontFamily, scheme).not.toBe(CASLON);
      expect(meta?.style.color, scheme).toBe(palettes[scheme].meta);
    }
  });

  it('una cifra dentro de un texto no cambia de familia: solo un importe o las cifras de una hora pasan a Caslon', () => {
    const markups = [
      draw(createElement(MoneyLabel, { money: { kind: 'falta', cents: 48000 } })),
      draw(createElement(ActionFooter, { figure: '$1,040.00', detail: 'Ganas $640.00', detailTone: 'salvia', action: { label: 'Ver', onPress: noop } })),
      draw(createElement(AgendaRow, { hour: '11:20 a. m.', name: 'Ramo', state: 'Apartado', money: { kind: 'pagado' }, client: 'Clienta' })),
      draw(createElement(Chip, { role: 'radio', label: 'Mañana', detail: '9:00 a 13:00', selected: false, onPress: noop })),
      draw(createElement(Chip, { role: 'radio', label: 'Al 69 %', detail: '$720.00', selected: false, onPress: noop })),
      draw(createElement(ListRow, { title: 'Rosa', meta: ['$9.00 el tallo', '12 tallos · $108.00'] })),
      draw(createElement(SystemField, { label: 'Importe', value: '0', onChangeText: noop, hint: 'Al 69 % del total' })),
      // La cantidad del selector va en Franklin 600 (Fable, PR 3): «4 tallos» nunca pasa a Caslon.
      draw(createElement(Stepper, { value: 4, onChange: noop, label: 'Tallos', unit: 'tallos' })),
    ];
    let nested = 0;
    for (const markup of markups) {
      for (const span of spans(markup)) {
        // Un texto con cifras que no es importe ni hora («Al 69 %», «9:00 a 13:00», «12 tallos · », «Al 69 % del total», «4 tallos») sigue en la sans;
        // en «12 tallos · $108.00» solo el importe pasa a Caslon, anidado.
        if (/\d/.test(span.text) && !onlyFigure(span.text)) expect(span.style.fontFamily, span.text).not.toBe(CASLON);
        // Un texto entero en Caslon (un título, la etiqueta del lleno, la cifra sola) no es una cifra dentro de un texto.
        if (span.style.fontFamily !== CASLON || !span.nested) continue;
        nested += 1;
        expect(onlyFigure(span.text), span.text).toBe(true);
      }
    }
    // La palabra y su cifra («Falta $480.00», «Ganas $640.00», «11:20 a. m.», «$9.00 el tallo», «12 tallos · $108.00»)
    // sí se ven juntas: cinco casos anidados.
    expect(nested).toBeGreaterThanOrEqual(5);
    // Caso negativo: el detector rechaza un texto que mete «Al 69 %» o «12 tallos» en Caslon.
    expect(onlyFigure('Al 69 %')).toBe(false);
    expect(onlyFigure('12 tallos · $108.00')).toBe(false);
    expect(onlyFigure(' $480.00')).toBe(true);
    expect(onlyFigure('11:20')).toBe(true);
  });
});

/** ¿El código escribe una sombra que no es un anillo de foco? */
function shadowsIn(code: string): boolean {
  if (/shadow(Color|Offset|Opacity|Radius)|elevation\s*:|floatShadow\(|buttonShadow\(/.test(code)) return true;
  for (const match of code.matchAll(/boxShadow:\s*(`[^`]*`|'[^']*'|"[^"]*")/g)) {
    if (!/^.0 0 0 \d+px /.test(match[1] ?? '')) return true;
  }
  return false;
}

/** Un importe solo («$480.00») o las cifras de una hora («11:20»): lo único que va en Caslon dentro de un texto. */
function onlyFigure(text: string): boolean {
  return /^\s*-?\$\s?[\d,]+(\.\d+)?\s*$/.test(text) || /^\d{1,2}:\d{2}$/.test(text.trim()) || /^\s*[\d,.:]+\s*$/.test(text) && /\d/.test(text);
}
