// #137 (P-32): the welcome shows once, only on a phone without an account, and again only when asked from Ayuda.
import { describe, expect, it } from 'vitest';
import { welcomeFromMeta, welcomeIsOpen } from './firstRun';

describe('bienvenida del primer uso', () => {
  it('un teléfono nuevo sin cuenta la ve; ya vista, no', () => {
    const fresh = welcomeFromMeta(null, null, null, null);
    expect(fresh).toEqual({ seen: false, tip: false });
    expect(welcomeIsOpen(fresh, null, false)).toBe(true);
    expect(welcomeIsOpen(welcomeFromMeta('si', 'si', null, null), null, false)).toBe(false);
  });

  it('un teléfono con cuenta cuenta como visto aunque su meta no lo diga', () => {
    expect(welcomeFromMeta(null, null, 'ABC-123', null).seen).toBe(true);
  });

  it('con cuenta no se abre aunque la marca diga que no la vio', () => {
    expect(welcomeIsOpen({ seen: false, tip: false }, 'ABC-123', false)).toBe(false);
  });

  it('mientras el meta carga no se abre, y desde Ayuda se abre siempre', () => {
    expect(welcomeIsOpen(null, null, false)).toBe(false);
    expect(welcomeIsOpen({ seen: true, tip: false }, 'ABC-123', true)).toBe(true);
  });

  it('lo sabido en memoria sobrevive al cambio de almacén al entrar', () => {
    expect(welcomeFromMeta(null, null, null, { seen: true, tip: true })).toEqual({ seen: true, tip: true });
    expect(welcomeFromMeta('si', 'no', null, null).tip).toBe(false);
  });
});
