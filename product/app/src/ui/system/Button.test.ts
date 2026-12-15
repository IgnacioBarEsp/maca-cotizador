// Botón del sistema base (lote 2, E5–E6): tres niveles más destructivo, deshabilitado con causa, ocupado y presión.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('react-native', async () => (await import('./testDoubles')).reactNativeDouble);
vi.mock('react-native-reanimated', async () => (await import('./testDoubles')).reanimatedDouble);
vi.mock('lucide-react-native', async () => { const d = await import('./testDoubles'); return d.lucideDouble(d.LUCIDE_NAMES); });
vi.mock('../kit', () => ({ useReducedMotion: () => false }));

import { actionSucceeded, buttonLook, createButtonPress, createKeyGate, createSingleFlight, SystemButton, type ButtonProps } from './Button';
import { SystemProvider } from './SystemProvider';
import { readable } from './testDoubles';
import { contrast, DISABLED_OPACITY, palettes } from './tokens';

function draw(props: Partial<ButtonProps>, scheme: 'dia' | 'noche' = 'dia') {
  return readable(renderToStaticMarkup(createElement(SystemProvider, { scheme, reducedMotion: false },
    createElement(SystemButton, { label: 'Registrar $480.00 en efectivo', onPress: () => undefined, ...props }))));
}

describe('SystemButton', () => {
  it('primario: lleno tinta, texto marfil, 52 de alto', () => {
    const look = buttonLook(palettes.dia, 'primario', false);
    expect(look).toEqual({ background: '#2E4A63', text: '#FFFDF9', border: null, rule: null, height: 52 });
    expect(draw({})).toContain('"minHeight":52');
    // P-53 (B3): radio 4 y etiqueta en Libre Caslon 17/22.
    expect(draw({})).toContain('"borderRadius":4');
    expect(draw({})).toContain('"fontFamily":"LibreCaslonText_400Regular"');
  });

  it('a × 2 la etiqueta del lleno llega a 32/38, no a 34/44 (§2.7; QA #411, m1); el secundario no lleva tope', () => {
    const filled = draw({});
    expect(filled).toContain('"fontSize":"min(1.0625rem, 32px)","lineHeight":"min(1.375rem, 38px)"');
    expect(filled).not.toMatch(/"fontSize":17,"lineHeight":22[,}]/);
    for (const props of [{ destructive: true }, { disabled: true, reason: 'Falta la fecha' }, { busy: true }]) {
      expect(draw(props), JSON.stringify(props)).toContain('"fontSize":"min(1.0625rem, 32px)"');
    }
    expect(draw({ level: 'secundario', label: 'Ver comprobante' })).not.toContain('min(1.0625rem');
  });

  it('en Noche el primario se invierte: lleno marfil con texto oscuro', () => {
    expect(buttonLook(palettes.noche, 'primario', false)).toMatchObject({ background: '#F2ECE1', text: '#141A21' });
    expect(buttonLook(palettes.noche, 'primario', true)).toMatchObject({ background: '#F0988E', text: '#141A21' });
  });

  it('P-53 (B3): el secundario es texto en tinta con raya de 1 px a 3 px, sin contorno; el terciario mide 48 y no tiene raya', () => {
    const markup = draw({ level: 'secundario', label: 'Ver comprobante' });
    expect(markup).not.toMatch(/"borderWidth":1\.5/);
    expect(markup).toContain('"borderBottomWidth":1,"paddingBottom":3,"borderBottomColor":"#2E4A63"');
    expect(markup).toContain('"fontFamily":"LibreFranklin_500Medium","fontSize":16');
    expect(markup).not.toContain('"borderColor":"#8E8474"');
    expect(buttonLook(palettes.noche, 'secundario', false)).toMatchObject({ border: null, rule: palettes.noche.ink });
    expect(buttonLook(palettes.dia, 'terciario', false)).toEqual({ background: 'transparent', text: '#2E4A63', border: null, rule: null, height: 48 });
    expect(draw({ level: 'terciario', label: 'Cancelar' })).not.toContain('borderBottomWidth');
  });

  it('destructivo: texto terracota en menús y lleno terracota solo como primario', () => {
    expect(buttonLook(palettes.dia, 'terciario', true).text).toBe('#9B2C2C');
    expect(buttonLook(palettes.dia, 'primario', true)).toMatchObject({ background: '#9B2C2C', text: '#FFFDF9' });
  });

  it('cada texto de botón contrasta 4.5:1 o más en Día y en Noche', () => {
    for (const scheme of ['dia', 'noche'] as const) {
      const c = palettes[scheme];
      for (const level of ['primario', 'secundario', 'terciario'] as const) {
        for (const destructive of [false, true]) {
          const look = buttonLook(c, level, destructive);
          const behind = look.background === 'transparent' ? c.surface : look.background;
          expect(contrast(look.text, behind), `${scheme} ${level} ${destructive}`).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
  });

  it('P-53 (B3): apagado con relleno tonal, etiqueta #525C66 a contraste pleno, sin opacidad, y la causa escrita debajo', () => {
    const markup = draw({ disabled: true, reason: 'Falta la fecha de entrega' });
    expect(markup).not.toContain(`"opacity":${DISABLED_OPACITY}`);
    expect(markup).toContain('aria-disabled="true"');
    expect(markup).toContain('>Falta la fecha de entrega</span>');
    expect(markup).toContain('"backgroundColor":"#EAE3D6"');
    expect(markup).not.toContain('"backgroundColor":"#2E4A63"');
    expect(markup).toContain('"color":"#525C66"');
    for (const scheme of ['dia', 'noche'] as const) {
      const look = buttonLook(palettes[scheme], 'primario', false, true);
      expect(contrast(look.text, look.background), scheme).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('ocupado no es apagado: conserva el lleno de tinta mientras dice «Registrando…»', () => {
    const markup = draw({ busy: true });
    expect(markup).toContain('"backgroundColor":"#2E4A63"');
    expect(markup).toContain('Registrando…');
    // Apagado y ocupado a la vez: manda el ocupado, sigue lleno y no tonal (QA #411, m4, B6).
    const both = draw({ busy: true, disabled: true, reason: 'Falta la fecha' });
    expect(both).toContain('"backgroundColor":"#2E4A63"');
    expect(both).not.toContain('"backgroundColor":"#EAE3D6"');
  });

  it('el secundario y el terciario no llevan el relleno lateral del lleno (QA #411, m4, B9)', () => {
    expect(draw({})).toContain('"paddingHorizontal":20');
    for (const level of ['secundario', 'terciario'] as const) {
      const markup = draw({ level, label: 'Ver comprobante' });
      expect(markup, level).toContain('"paddingHorizontal":12');
      expect(markup, level).not.toContain('"paddingHorizontal":20');
    }
  });

  it('nunca corta su texto: sin límite de líneas', () => {
    expect(draw({})).not.toMatch(/numberOfLines|text-overflow|-webkit-line-clamp/);
    expect(draw({})).toContain('"flexShrink":1');
  });

  it('un botón activo no escribe causa aunque la tenga', () => {
    expect(draw({ reason: 'Falta la fecha de entrega' })).not.toContain('Falta la fecha de entrega');
  });

  it('ocupado: dice «Registrando…», muestra indicador y queda bloqueado', () => {
    const markup = draw({ busy: true });
    expect(markup).toContain('aria-label="Registrando…"');
    expect(markup).toContain('aria-busy="true"');
    expect(markup).toContain('<progress');
    expect(markup).not.toContain('>Registrar $480.00 en efectivo<');
  });
});

describe('bloqueo del segundo toque (E5; Astra #401, Major 4 y Minor 5)', () => {
  const deferred = () => {
    let resolve!: () => void;
    let reject!: (error: Error) => void;
    const promise = new Promise<void>((ok, fail) => { resolve = ok; reject = fail; });
    return { promise, resolve, reject };
  };

  it('dos toques antes del repintado escriben una sola vez', () => {
    const states: boolean[] = [];
    const flight = createSingleFlight((pending) => states.push(pending));
    const save = deferred();
    const write = vi.fn(() => save.promise);
    expect(flight.press(write, false)).not.toBeNull();
    expect(flight.press(write, false)).toBeNull();
    expect(write).toHaveBeenCalledTimes(1);
    expect(flight.running).toBe(true);
    expect(states).toEqual([true]);
  });

  it('al cumplirse se desbloquea y el siguiente toque vuelve a escribir', async () => {
    const flight = createSingleFlight(() => undefined);
    const save = deferred();
    const write = vi.fn(() => save.promise);
    const first = flight.press(write, false);
    save.resolve();
    await first;
    expect(flight.running).toBe(false);
    flight.press(() => undefined, false);
    flight.press(write, false);
    expect(write).toHaveBeenCalledTimes(2);
  });

  it('al fallar se desbloquea para reintentar y no deja una promesa rechazada sin atender', async () => {
    const unhandled = vi.fn();
    process.on('unhandledRejection', unhandled);
    try {
      const states: boolean[] = [];
      const flight = createSingleFlight((pending) => states.push(pending));
      const save = deferred();
      const first = flight.press(() => save.promise, false);
      save.reject(new Error('sin red'));
      await expect(first).resolves.toBe(false);
      await new Promise((done) => setTimeout(done, 0));
      expect(unhandled).not.toHaveBeenCalled();
      expect(states).toEqual([true, false]);
      const retry = vi.fn();
      flight.press(retry, false);
      expect(retry).toHaveBeenCalledOnce();
    } finally {
      process.off('unhandledRejection', unhandled);
    }
  });

  it('Enter repetido en web o escritorio: la repetición de tecla llega como muchos toques y escribe una vez', async () => {
    const flight = createSingleFlight(() => undefined);
    const save = deferred();
    const write = vi.fn(() => save.promise);
    // Una tecla mantenida repite keydown cada ~30 ms; cada uno llama a press antes de que React repinte el botón.
    const presses = Array.from({ length: 12 }, () => flight.press(write, false));
    expect(write).toHaveBeenCalledTimes(1);
    expect(presses.filter((p) => p === null)).toHaveLength(11);
    save.resolve();
    await presses[0];
    flight.press(write, false);
    expect(write).toHaveBeenCalledTimes(2);
  });

  it('con `busy` impuesto no escribe; una acción sin promesa no bloquea', () => {
    const flight = createSingleFlight(() => undefined);
    const write = vi.fn();
    expect(flight.press(write, true)).toBeNull();
    expect(write).not.toHaveBeenCalled();
    flight.press(write, false);
    flight.press(write, false);
    expect(write).toHaveBeenCalledTimes(2);
  });
});

describe('confirmación que sale y tecla mantenida (Astra R2, F y H)', () => {
  it('con holdOnSuccess, un borrado que salió bien no se repite hasta reset(); si falla, se puede reintentar', async () => {
    const flight = createSingleFlight(() => undefined, { holdOnSuccess: true });
    const write = vi.fn(() => Promise.resolve());
    await flight.press(write, false);
    // La hoja sigue saliendo: el clic a los 4,008 ms de Astra ya no programa otro borrado.
    expect(flight.press(write, false)).toBeNull();
    expect(write).toHaveBeenCalledTimes(1);
    flight.reset();
    await flight.press(write, false);
    expect(write).toHaveBeenCalledTimes(2);
    const failing = createSingleFlight(() => undefined, { holdOnSuccess: true });
    const broken = vi.fn(() => Promise.reject(new Error('sin red')));
    await expect(failing.press(broken, false)).resolves.toBe(false);
    await failing.press(broken, false);
    expect(broken).toHaveBeenCalledTimes(2);
  });

  it('una promesa cumplida con null o false es un fallo: se libera aunque pida holdOnSuccess (Reemplazo Astra R3, F)', async () => {
    expect([actionSucceeded(null), actionSucceeded(false), actionSucceeded(undefined), actionSucceeded({ id: 1 }), actionSucceeded(true)]).toEqual([false, false, true, true, true]);
    for (const value of [null, false]) {
      const states: boolean[] = [];
      const flight = createSingleFlight((pending) => states.push(pending), { holdOnSuccess: true });
      await expect(flight.press(() => Promise.resolve(value), false)).resolves.toBe(false);
      expect(flight.running).toBe(false);
      expect(states).toEqual([true, false]);
    }
  });

  it('el botón junta el bloqueo y el filtro de la tecla: la secuencia de Edge con Enter mantenido escribe una vez (H1)', () => {
    const write = vi.fn();
    const button = createButtonPress(() => undefined);
    // Enter abajo: un keydown y su click sin tecla; luego cinco repeticiones, cada una con su click.
    button.onKeyDown({ key: 'Enter', repeat: false }, 0);
    button.press(write, false, undefined, 1);
    for (let i = 1; i <= 5; i += 1) {
      button.onKeyDown({ key: 'Enter', repeat: true }, i * 40);
      button.press(write, false, undefined, i * 40 + 1);
    }
    button.onKeyUp({ key: 'Enter' });
    expect(write).toHaveBeenCalledTimes(1);
    // Soltar y volver a pulsar sí escribe otra vez; un toque con el dedo, también.
    button.onKeyDown({ key: 'Enter', repeat: false }, 1000);
    button.press(write, false, { key: 'Enter' }, 1001);
    button.onKeyUp({ key: 'Enter' });
    button.press(write, false, undefined, 5000);
    expect(write).toHaveBeenCalledTimes(3);
  });

  it('el botón escucha la tecla: sin onKeyDown y onKeyUp no hay filtro (H2)', () => {
    const markup = draw({ label: 'Registrar' });
    expect(markup).toMatch(/role="button"[^>]*data-keys="true"|data-keys="true"[^>]*role="button"/);
  });

  it('Enter mantenido: las repeticiones no cuentan hasta soltar la tecla, también con acción síncrona', () => {
    const gate = createKeyGate();
    const toggle = vi.fn();
    const keyupPress = () => { if (gate.allow()) toggle(); };
    // Lo que midió Astra: cuatro eventos de una pulsación sostenida (el primero real, los demás con repeat).
    gate.down(false); keyupPress();
    for (let i = 0; i < 3; i += 1) { gate.down(true); keyupPress(); }
    expect(toggle).toHaveBeenCalledTimes(1);
    gate.up();
    // Soltar y volver a pulsar sí cuenta.
    gate.down(false); keyupPress(); gate.up();
    expect(toggle).toHaveBeenCalledTimes(2);
  });

  it('en Edge cada keydown repetido produce un click sin tecla: mientras la tecla está abajo, cuenta como teclado', () => {
    const gate = createKeyGate(600);
    const toggle = vi.fn();
    const click = (now: number) => { if (!gate.fromKeyboard(now) || gate.allow()) toggle(); };
    gate.down(false, 0); click(1);
    gate.down(true, 500); click(501);
    gate.down(true, 533); click(534);
    gate.up();
    expect(toggle).toHaveBeenCalledTimes(1);
    // Un clic de ratón después de soltar sí cuenta.
    click(900);
    expect(toggle).toHaveBeenCalledTimes(2);
    // Si se pierde el keyup, el ratón vuelve a funcionar a los 600 ms del último keydown.
    gate.down(false, 1000); click(1001);
    click(1700);
    expect(toggle).toHaveBeenCalledTimes(4);
  });

  it('si el keyup se perdió (el botón ocupado soltó el foco), la siguiente pulsación real sí cuenta', () => {
    const gate = createKeyGate();
    gate.down(false, 0);
    expect(gate.allow()).toBe(true);
    // Sin keyup: la tecla se soltó fuera del botón.
    gate.down(false, 2000);
    expect(gate.allow()).toBe(true);
  });

  it('caso negativo: sin una pulsación nueva, una activación por teclado no pasa', () => {
    const gate = createKeyGate();
    expect(gate.allow()).toBe(false);
    gate.down(true);
    expect(gate.allow()).toBe(false);
  });
});
