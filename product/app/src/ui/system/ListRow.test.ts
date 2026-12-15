// Fila de lista y selector de cantidad (lote 2, tokens.css §16).
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

const textScale = vi.hoisted(() => ({ value: 1 }));
vi.mock('react-native', async () => (await import('./testDoubles')).reactNativeDouble);
vi.mock('react-native-reanimated', async () => (await import('./testDoubles')).reanimatedDouble);
vi.mock('lucide-react-native', async () => { const d = await import('./testDoubles'); return d.lucideDouble(d.LUCIDE_NAMES); });
vi.mock('../kit', () => ({ useReducedMotion: () => false }));
vi.mock('../textScale', () => ({ LARGE_TEXT: 1.5, useTextScale: () => textScale.value }));

import { ListRow, rowStacks } from './ListRow';
import { Surface, surfaceRadii } from './Surface';
import { quantityFieldWidth, Stepper, stepValue } from './Stepper';
import { SystemProvider } from './SystemProvider';
import { readable } from './testDoubles';
import { contrast, DISABLED_OPACITY, palettes } from './tokens';

function draw(node: ReactElement, scheme: 'dia' | 'noche' = 'dia') {
  return readable(renderToStaticMarkup(createElement(SystemProvider, { scheme, reducedMotion: false }, node)));
}

afterEach(() => { textScale.value = 1; });

describe('ListRow', () => {
  const row = (props: Record<string, unknown> = {}) => createElement(ListRow, { title: 'Ana López', meta: 'Entrega hoy 16:00', value: '$480.00', onPress: () => undefined, ...props });

  it('56 de alto, línea inferior y ninguna caja', () => {
    const markup = draw(row());
    expect(markup).toContain('"minHeight":56');
    expect(markup).toContain('"borderBottomWidth":1');
    expect(markup).toContain('"borderBottomColor":"#E3DCD0"');
    expect(markup).not.toMatch(/"borderWidth"|"borderRadius"/);
  });

  it('título rowTitle en tinta, meta debajo, valor a la derecha y chevrón cuando navega', () => {
    const markup = draw(row());
    expect(markup).toContain('"fontSize":16');
    expect(markup).toContain('>Ana López</span>');
    expect(markup).toContain('>Entrega hoy 16:00</span>');
    expect(markup).toContain('"textAlign":"right"');
    expect(markup).toContain('data-icon="ChevronRight"');
    expect(markup).toContain('role="button"');
    expect(markup).toContain('aria-label="Ana López, Entrega hoy 16:00, $480.00"');
  });

  it('lote 4 (P-50): miniatura antes del texto, varias líneas de meta y el nombre que se oye', () => {
    const markup = draw(row({ leading: createElement('span', null, 'foto'), meta: ['$9.00 el tallo', '12 tallos · $108.00'], value: undefined, accessibilityLabel: 'Cambiar Rosa' }));
    expect(markup.indexOf('foto')).toBeLessThan(markup.indexOf('Ana López'));
    expect(markup).toContain('>$9.00 el tallo</span>');
    expect(markup).toContain('>12 tallos · $108.00</span>');
    expect(markup).toContain('aria-label="Cambiar Rosa"');
  });

  it('lote 4 (P-50): el control de la derecha queda fuera del botón (nunca un botón dentro de otro) y baja al 200 %', () => {
    const control = createElement('button', { 'aria-label': 'Sumar uno' });
    const markup = draw(row({ trailing: control }));
    const press = markup.indexOf('role="button" aria-label="Ana López');
    const pressEnd = markup.indexOf('</div>', markup.indexOf('$480.00'));
    expect(press).toBeGreaterThan(-1);
    expect(markup.indexOf('aria-label="Sumar uno"')).toBeGreaterThan(pressEnd);
    expect(markup).toContain('"minHeight":48');
    textScale.value = 2;
    expect(draw(row({ trailing: control }))).toContain('"flexDirection":"column"');
  });

  it('lote 4 (P-50): apagada no responde ni se tiñe; caso negativo: encendida sí es botón activo', () => {
    expect(draw(row({ disabled: true }))).toMatch(/aria-disabled="true"/);
    expect(draw(row())).not.toMatch(/aria-disabled="true"/);
  });

  it('caso negativo: sin onPress no es botón ni lleva chevrón', () => {
    const markup = draw(row({ onPress: undefined }));
    expect(markup).not.toContain('role="button"');
    expect(markup).not.toContain('ChevronRight');
    expect(draw(row({ chevron: false }))).not.toContain('ChevronRight');
  });

  it('título, meta y línea a 4.5:1 sobre superficie y fondo en Día y Noche', () => {
    for (const scheme of ['dia', 'noche'] as const) {
      const c = palettes[scheme];
      for (const behind of [c.surface, c.bg]) {
        expect(contrast(c.ink, behind)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(c.meta, behind), `${scheme} meta`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('al 200 % el valor baja debajo del título', () => {
    expect(rowStacks(1)).toBe(false);
    expect(rowStacks(2)).toBe(true);
    textScale.value = 2;
    expect(draw(row())).toContain('"flexDirection":"column"');
  });
});

describe('Stepper', () => {
  const stepper = (props: Record<string, unknown> = {}) => createElement(Stepper, { value: 3, onChange: () => undefined, label: 'Tallos', unit: 'tallos', ...props });

  it('botones − y + de 48 en tonal, sin contorno, con su nombre hablado', () => {
    const markup = draw(stepper());
    expect(markup).toContain('aria-label="Quitar uno, Tallos"');
    expect(markup).toContain('aria-label="Agregar uno, Tallos"');
    expect(markup).toContain('data-icon="Minus"');
    expect(markup).toContain('data-icon="Plus"');
    expect(markup.match(/"width":48,"height":48/g)).toHaveLength(2);
    expect(markup).toContain('"backgroundColor":"#EAE4D8"');
    expect(markup).not.toMatch(/"border(Width|Color)"/);
  });

  it('cifra tabular al centro, anunciada al cambiar', () => {
    const markup = draw(stepper());
    expect(markup).toContain('>3 tallos</span>');
    expect(markup).toContain('"fontVariant":["tabular-nums"]');
    expect(markup).toContain('aria-live="polite"');
    expect(markup).toContain('aria-label="Tallos: 3 tallos"');
  });

  it('en el mínimo el − queda al 38 % y deshabilitado; caso negativo: el + no', () => {
    const markup = draw(stepper({ value: 0 }));
    expect(markup).toMatch(/aria-label="Quitar uno, Tallos" aria-disabled="true"/);
    expect(markup).not.toMatch(/aria-label="Agregar uno, Tallos" aria-disabled="true"/);
    expect(markup).toContain(`"opacity":${DISABLED_OPACITY}`);
  });

  it('nunca sale de [min, max]', () => {
    expect(stepValue(0, -1, 0, 10)).toBe(0);
    expect(stepValue(10, 1, 0, 10)).toBe(10);
    expect(stepValue(4, 1, 0, 10)).toBe(5);
    expect(draw(stepper({ value: 5, max: 5 }))).toMatch(/aria-label="Agregar uno, Tallos" aria-disabled="true"/);
  });

  it('lote 4 (P-50): pasos de medio paquete sin salir de [min, max]', () => {
    expect(stepValue(1, 1, 0, 10, 0.5)).toBe(1.5);
    expect(stepValue(0.5, -1, 0, 10, 0.5)).toBe(0);
    expect(stepValue(0.5, -1, 0.5, 10, 0.5)).toBe(0.5);
  });

  it('lote 4 (P-50): con `input`, la cantidad se escribe en un campo numérico con su nombre y su unidad', () => {
    const markup = draw(stepper({ label: 'Rosa ficticia', unit: 'tallos', labelHidden: true, input: { text: '4', onChangeText: () => undefined } }));
    expect(markup).toContain('aria-label="Cantidad de Rosa ficticia, en tallos"');
    expect(markup).toContain('value="4"');
    expect(markup).toContain('inputMode="decimal"');
    expect(markup).toContain('aria-label="Quitar uno, Rosa ficticia"');
    // Con el nombre oculto no se repite arriba: lo dice la fila de la receta.
    expect(markup).not.toMatch(/>Rosa ficticia<\/span>/);
    // Caso negativo: lo escrito que no se lee queda marcado, con borde terracota y aria-invalid.
    const wrong = draw(stepper({ label: 'Rosa ficticia', unit: 'tallos', labelHidden: true, input: { text: '1/2', onChangeText: () => undefined, invalid: true } }));
    expect(wrong).toContain('aria-invalid="true"');
    expect(wrong).toContain('"borderColor":"#9B2C2C"');
    expect(markup).not.toContain('aria-invalid="true"');
  });

  it('lote 4 (P-50): con `input`, el campo mide lo que su cifra (48 de mínimo, crece con lo escrito y con el texto) y los pasos van a 4, como el prototipo', () => {
    expect(quantityFieldWidth('18', 1)).toBe(48);
    expect(quantityFieldWidth('12.5', 1)).toBeGreaterThan(48);
    expect(quantityFieldWidth('18', 2)).toBeGreaterThan(48);
    expect(quantityFieldWidth('0.1234567', 2)).toBe(96);
    const markup = draw(stepper({ label: 'Rosa ficticia', unit: 'tallos', labelHidden: true, input: { text: '18', onChangeText: () => undefined } }));
    expect(markup).toContain('"width":48');
    expect(markup).toMatch(/"flexDirection":"row","alignItems":"center","gap":4/);
  });

  it('ícono y cifra a 4.5:1 en Día y Noche', () => {
    for (const scheme of ['dia', 'noche'] as const) {
      const c = palettes[scheme];
      expect(contrast(c.ink, c.skeleton), `${scheme} ícono sobre tonal`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(c.ink, c.surface), `${scheme} cifra`).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('Surface (lote 4, P-50)', () => {
  it('superficie con radio de tarjeta y 16 a los lados, sin borde; en Noche cambia con el tema', () => {
    const dia = draw(createElement(Surface, { testID: 'receta', children: 'x' }));
    expect(dia).toContain(`"backgroundColor":"${palettes.dia.surface}"`);
    expect(dia).toContain('"borderRadius":16');
    expect(dia).toContain('"paddingHorizontal":16');
    expect(dia).not.toMatch(/"borderWidth"/);
    expect(draw(createElement(Surface, { children: 'x' }), 'noche')).toContain(`"backgroundColor":"${palettes.noche.surface}"`);
  });
});

describe('Surface partida y fila de dos renglones (lote 5, P-54)', () => {
  it('cada pedazo lleva solo sus radios: arriba los de arriba, en medio ninguno, abajo los de abajo', () => {
    expect(surfaceRadii('whole')).toEqual({ borderRadius: 16 });
    expect(surfaceRadii('top')).toMatchObject({ borderTopLeftRadius: 16, borderBottomLeftRadius: 0 });
    expect(surfaceRadii('middle')).toMatchObject({ borderTopLeftRadius: 0, borderBottomRightRadius: 0 });
    expect(surfaceRadii('bottom')).toMatchObject({ borderTopRightRadius: 0, borderBottomRightRadius: 16 });
    const middle = draw(createElement(Surface, { part: 'middle', children: 'x' }));
    expect(middle).not.toMatch(/"borderRadius":16|"paddingTop"|"paddingBottom"/);
  });

  it('el estado va en tinta seminegrita sin caja ni opacidad, y «c/tallo» bajo el precio', () => {
    const markup = draw(createElement(ListRow, { title: 'Tulipán ficticio', status: 'No disponible', meta: 'Paquete de 6 · $360.00', value: '$60.00', valueMeta: 'c/tallo', onPress: () => undefined }));
    expect(markup).toMatch(new RegExp('"fontFamily":"[^"]*Semi[^"]*"[^>]*"color":"' + palettes.dia.ink + '"[^>]*>No disponible<', 'i'));
    expect(markup).not.toMatch(/"opacity"|"borderRadius"/);
    expect(markup.indexOf('>$60.00<')).toBeLessThan(markup.indexOf('>c/tallo<'));
    expect(markup).toContain('Tulipán ficticio, No disponible, Paquete de 6 · $360.00, $60.00, c/tallo');
    // Sin valor no hay línea suelta bajo él.
    expect(draw(createElement(ListRow, { title: 'x', valueMeta: 'c/tallo' }))).not.toContain('c/tallo<');
  });
});

describe('ListRow · cifras (lote 4, Fable)', () => {
  it('el valor con dinero lleva cifras tabulares; «+ 1» no, para que su «1» no cambie de letra', () => {
    const money = draw(createElement(ListRow, { title: 'Rosa', value: '$480.00' }));
    expect(money).toMatch(/"fontVariant":\["tabular-nums"\][^>]*>\$480\.00</);
    const plain = draw(createElement(ListRow, { title: 'Rosa', value: '+ 1' }));
    expect(plain).not.toContain('tabular-nums');
  });
});
