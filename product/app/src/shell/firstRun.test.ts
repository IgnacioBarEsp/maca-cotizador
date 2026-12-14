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

// #352 (P-39): the tutorial of Precios y descuentos.
import { pricingTutorialMarks, pricingTutorialOn, tutorialSeenFromMeta, type PricingTutorialGate } from './firstRun';

const gate = (over: Partial<PricingTutorialGate> = {}): PricingTutorialGate =>
  ({ seen: false, replay: false, editable: true, firstTipPending: false, pendingReview: false, ...over });

describe('tutorial de Precios y descuentos', () => {
  it('se muestra la primera vez que Precios se puede editar y no espera otro aviso', () => {
    expect(pricingTutorialOn(gate())).toBe(true);
  });

  it('visto, o mientras el meta carga, no se muestra solo', () => {
    expect(pricingTutorialOn(gate({ seen: true }))).toBe(false);
    expect(pricingTutorialOn(gate({ seen: null }))).toBe(false);
  });

  it('sin cuenta no aparece solo ni se marca como visto', () => {
    expect(pricingTutorialOn(gate({ editable: false }))).toBe(false);
    expect(pricingTutorialMarks({ replay: false, editable: false })).toBe(false);
  });

  it('espera al aviso de Cotizar y a los precios por revisar: un solo aviso a la vez', () => {
    expect(pricingTutorialOn(gate({ firstTipPending: true }))).toBe(false);
    expect(pricingTutorialOn(gate({ pendingReview: true }))).toBe(false);
  });

  it('desde Ayuda se abre siempre, incluso sin cuenta, y no cambia la marca', () => {
    expect(pricingTutorialOn(gate({ replay: true, seen: true, editable: false, firstTipPending: true }))).toBe(true);
    expect(pricingTutorialMarks({ replay: true, editable: true })).toBe(false);
  });

  it('«Entendido» lo marca cuando se abrió solo con Precios editable', () => {
    expect(pricingTutorialMarks({ replay: false, editable: true })).toBe(true);
  });

  it('la marca vive en el meta y sobrevive en memoria al cambio de almacén', () => {
    expect(tutorialSeenFromMeta('si', null)).toBe(true);
    expect(tutorialSeenFromMeta(null, null)).toBe(false);
    expect(tutorialSeenFromMeta(null, true)).toBe(true);
  });
});
