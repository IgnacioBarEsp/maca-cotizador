import { act, createElement, type ReactNode } from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { SEED_SETTINGS } from '../../../shared/src/domain/seed';
import { readRules117 } from '../order/rules117';
import { Rules117 } from './Rules117.web';

// ── DOM falso mínimo: React DOM monta de verdad y aquí se leen props, atributos y foco.
let focused: Record<string, any> | null = null;
function makeNode(nodeType: number, tagName = ''): Record<string, any> {
  const attrs = new Map<string, string>();
  const node: Record<string, any> = {
    nodeType, tagName, nodeValue: '', childNodes: [], style: {}, namespaceURI: 'http://www.w3.org/1999/xhtml',
    ownerDocument: null, parentNode: null, attributes: attrs,
    appendChild(child: Record<string, any>) { child.parentNode = node; node.childNodes.push(child); return child; },
    insertBefore(child: Record<string, any>, before: Record<string, any> | null) {
      child.parentNode = node;
      const at = before ? node.childNodes.indexOf(before) : -1;
      if (at >= 0) node.childNodes.splice(at, 0, child); else node.childNodes.push(child);
      return child;
    },
    removeChild(child: Record<string, any>) { const at = node.childNodes.indexOf(child); if (at >= 0) node.childNodes.splice(at, 1); child.parentNode = null; return child; },
    addEventListener() {}, removeEventListener() {},
    setAttribute(name: string, value: unknown) { attrs.set(name, String(value)); },
    removeAttribute(name: string) { attrs.delete(name); },
    getAttribute(name: string) { return attrs.has(name) ? attrs.get(name)! : null; },
    hasAttribute(name: string) { return attrs.has(name); },
    focus() { focused = node; fakeDoc.activeElement = node; },
  };
  return node;
}
const fakeDoc: Record<string, any> = {
  nodeType: 9, activeElement: null, body: null,
  addEventListener() {}, removeEventListener() {},
  createElement: (tag: string) => {
    const node = Object.assign(makeNode(1, tag.toUpperCase()), { ownerDocument: fakeDoc });
    if (tag === 'body') fakeDoc.body = node;
    return node;
  },
  createElementNS: (_ns: string, tag: string) => Object.assign(makeNode(1, tag.toUpperCase()), { ownerDocument: fakeDoc }),
  createTextNode: (text: string) => Object.assign(makeNode(3), { nodeValue: text, ownerDocument: fakeDoc }),
  createComment: () => Object.assign(makeNode(8), { ownerDocument: fakeDoc }),
};
const globals = globalThis as Record<string, unknown>;
const previous = { act: globals.IS_REACT_ACT_ENVIRONMENT, document: globals.document, window: globals.window };
let createRoot: (target: unknown) => { render(node: ReactNode): void; unmount(): void };
let root: { render(node: ReactNode): void; unmount(): void } | null = null;

beforeAll(async () => {
  globals.IS_REACT_ACT_ENVIRONMENT = true;
  globals.document = fakeDoc;
  globals.window = { document: fakeDoc, HTMLIFrameElement: function FakeIframe() {} };
  const clientModule: string = 'react-dom/client';
  ({ createRoot } = await import(clientModule));
});
afterAll(() => {
  Object.assign(globals, { IS_REACT_ACT_ENVIRONMENT: previous.act, document: previous.document, window: previous.window });
});
afterEach(async () => {
  if (root) await act(async () => root?.unmount());
  root = null;
  focused = null;
  fakeDoc.activeElement = null;
});

function nodesOf(node: Record<string, any>): Record<string, any>[] {
  return [node, ...node.childNodes.flatMap((child: Record<string, any>) => nodesOf(child))];
}
function propsOf(node: Record<string, any> | undefined): Record<string, any> | null {
  if (!node) return null;
  const key = Object.keys(node).find((name) => name.startsWith('__reactProps$'));
  return key ? node[key] : null;
}
function byTestId(container: Record<string, any>, testId: string): Record<string, any> | undefined {
  return nodesOf(container).find((node) => propsOf(node)?.['data-testid'] === testId || node.getAttribute?.('data-testid') === testId);
}
function byId(container: Record<string, any>, id: string): Record<string, any> | undefined {
  return nodesOf(container).find((node) => propsOf(node)?.id === id || node.getAttribute?.('id') === id);
}
function textOf(node: Record<string, any> | undefined): string {
  if (!node) return '';
  if (node.nodeType === 3) return String(node.nodeValue ?? '');
  if (node.childNodes.length === 0 && typeof node.textContent === 'string') return node.textContent;
  return node.childNodes.map((child: Record<string, any>) => textOf(child)).join('');
}
function liveRegions(container: Record<string, any>): Record<string, any>[] {
  return nodesOf(container).filter((node) => {
    const props = propsOf(node);
    const role = props?.role ?? node.getAttribute?.('role');
    const live = props?.['aria-live'] ?? node.getAttribute?.('aria-live');
    return role === 'alert' || role === 'status' || role === 'log' || Boolean(live);
  });
}
async function click(container: Record<string, any>, testId: string): Promise<void> {
  const node = byTestId(container, testId);
  expect(node, testId).toBeTruthy();
  await act(async () => { propsOf(node)!.onClick(); });
}

async function mount(element: ReactNode): Promise<Record<string, any>> {
  const container = Object.assign(makeNode(1, 'DIV'), { ownerDocument: fakeDoc });
  root = createRoot(container);
  await act(async () => { root?.render(element); });
  return container;
}
async function rerender(element: ReactNode): Promise<void> {
  await act(async () => { root?.render(element); });
}

describe('Rules117 montada', () => {
  it('con conflictos deja una sola región viva, describe cada fila, nombra los botones, explica Guardar y enfoca el primer conflicto', async () => {
    const initial = readRules117({
      ...SEED_SETTINGS,
      zones: JSON.stringify([{ id: 'z1', name: 'Norte', suggestedCents: 9000 }]),
    }, 1);
    const fresh = readRules117({
      ...SEED_SETTINGS,
      zones: JSON.stringify([{ id: 'z1', name: 'Centro', suggestedCents: 9000 }]),
    }, 2);
    const onSave = vi.fn(() => undefined);
    const container = await mount(createElement(Rules117, { valores: initial, onSave }));

    const zoneInput = byTestId(container, 'rules-zone0')!;
    await act(async () => { propsOf(zoneInput)!.onChange({ target: { value: 'Sur' } }); });
    focused = null;
    await rerender(createElement(Rules117, { valores: fresh, onSave }));

    const live = liveRegions(container);
    expect(live).toHaveLength(1);
    expect(propsOf(live[0])?.role ?? live[0]!.getAttribute?.('role')).toBe('status');
    expect(textOf(byTestId(container, 'rules-conflict-alert'))).toContain('Hay 1 cambio por elegir antes de guardar.');

    const block = byTestId(container, 'rules-conflict-zones:z1')!;
    expect(propsOf(block)?.['aria-describedby']).toBe('rules-conflict-notice-zones-z1');
    const notice = byId(container, 'rules-conflict-notice-zones-z1')!;
    expect(textOf(notice)).toContain('La otra: Centro');
    expect(textOf(notice)).toContain('El tuyo: Sur');
    expect(propsOf(byTestId(container, 'rules-theirs-zones:z1'))?.['aria-label']).toBe('Conservar la otra: zona Centro');
    expect(propsOf(byTestId(container, 'rules-mine-zones:z1'))?.['aria-label']).toBe('Usar la mía: zona Sur');

    const save = byTestId(container, 'rules-save')!;
    expect(propsOf(save)?.disabled).toBe(true);
    expect(propsOf(save)?.['aria-describedby']).toBe('rules-save-cause');
    expect(textOf(byId(container, 'rules-save-cause'))).toBe('Elige primero en los cambios marcados.');

    const focusTarget = focused as Record<string, any> | null;
    expect(focusTarget).toBe(block);
    expect(focusTarget?.tagName).not.toBe('BUTTON');
  });

  it('si el resultado es noop avisa que no había cambios que guardar', async () => {
    const values = readRules117(SEED_SETTINGS, 1);
    const onSave = vi.fn(async () => ({ status: 'noop' as const }));
    const container = await mount(createElement(Rules117, { valores: values, onSave }));

    const advance = byTestId(container, 'rules-advance')!;
    await act(async () => { propsOf(advance)!.onChange({ target: { value: '60' } }); });
    const save = byTestId(container, 'rules-save')!;
    await act(async () => {
      propsOf(save)!.onClick();
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(onSave).toHaveBeenCalledTimes(1);
    const status = byTestId(container, 'rules-status')!;
    expect(textOf(status)).toBe('No había cambios que guardar.');
  });

  it('enfoca el primer conflicto en orden del DOM y al responder pasa al siguiente o al encabezado', async () => {
    const initial = readRules117({
      ...SEED_SETTINGS,
      zones: JSON.stringify([{ id: 'z1', name: 'Norte', suggestedCents: 9000 }]),
    }, 1);
    const fresh = readRules117({
      ...SEED_SETTINGS,
      zones: JSON.stringify([{ id: 'z1', name: 'Centro', suggestedCents: 9000 }]),
      shiftChangeCutoff: '22:00',
    }, 2);
    const onSave = vi.fn(() => undefined);
    const container = await mount(createElement(Rules117, { valores: initial, onSave }));
    const cut = byTestId(container, 'rules-cut')!;
    await act(async () => { propsOf(cut)!.onChange({ target: { value: '21' } }); });
    const zone = byTestId(container, 'rules-zone0')!;
    await act(async () => { propsOf(zone)!.onChange({ target: { value: 'Sur' } }); });
    focused = null;
    await rerender(createElement(Rules117, { valores: fresh, onSave }));

    const zoneBlock = byTestId(container, 'rules-conflict-zones:z1')!;
    expect(byTestId(container, 'rules-conflict-cut')).toBeTruthy();
    expect(focused).toBe(zoneBlock);
    expect(textOf(byTestId(container, 'rules-theirs-zones:z1'))).toBe('Conservar la otra');

    await click(container, 'rules-theirs-zones:z1');
    expect(focused).toBe(byTestId(container, 'rules-conflict-cut'));

    await click(container, 'rules-theirs-cut');
    expect(focused).toBe(byId(container, 'rulesBuyTitle'));
    expect(focused).not.toBe(fakeDoc.body);
    expect(liveRegions(container)).toHaveLength(1);
  });

  it('Conservar la otra en precios aplica la fila ajena aunque la pregunta sobreviva a otro rebase', async () => {
    const prices = [
      { id: 'p', label: '+160 %', multiplier: '2.6', isBase: true, percent: '100', isPromo: false },
      { id: 'm', label: '+80 %', multiplier: '1.8', isBase: false, percent: '69.2308', isPromo: false },
      { id: 'l', label: '+75 %', multiplier: '1.75', isBase: false, percent: '67.3077', isPromo: true },
    ];
    const initial = readRules117({ ...SEED_SETTINGS, factors: JSON.stringify(prices), pricingMode: 'independent' }, 1);
    const freshFactors = JSON.stringify(prices.map((row) => (row.id === 'p' ? { ...row, multiplier: '2.8' } : row)));
    const fresh1 = readRules117({ ...SEED_SETTINGS, factors: freshFactors, pricingMode: 'independent' }, 2);
    const fresh2 = readRules117({
      ...SEED_SETTINGS,
      factors: freshFactors,
      pricingMode: 'independent',
      shiftChangeCutoff: '22:00',
    }, 3);
    const container = await mount(createElement(Rules117, {
      valores: initial,
      onSave: vi.fn(() => undefined),
    }));
    await act(async () => { propsOf(byTestId(container, 'rules-f0')!)!.onChange({ target: { value: '3' } }); });
    await rerender(createElement(Rules117, { valores: fresh1, onSave: vi.fn(() => undefined) }));
    expect(byTestId(container, 'rules-conflict-factors')).toBeTruthy();
    await rerender(createElement(Rules117, { valores: fresh2, onSave: vi.fn(() => undefined) }));
    expect(byTestId(container, 'rules-conflict-factors')).toBeTruthy();
    await click(container, 'rules-theirs-factors');
    expect(propsOf(byTestId(container, 'rules-f0'))?.value).toBe('2.8');
    expect(propsOf(byTestId(container, 'rules-f1'))?.value).toBe('1.8');
  });

  it('Conservar la otra en precios aplica también la fila del choque anterior tras otro rebase', async () => {
    const prices = [
      { id: 'p', label: '+160 %', multiplier: '2.6', isBase: true, percent: '100', isPromo: false },
      { id: 'm', label: '+80 %', multiplier: '1.8', isBase: false, percent: '69.2308', isPromo: false },
      { id: 'l', label: '+75 %', multiplier: '1.75', isBase: false, percent: '67.3077', isPromo: true },
    ];
    const initial = readRules117({ ...SEED_SETTINGS, factors: JSON.stringify(prices), pricingMode: 'independent' }, 1);
    const freshFactors = JSON.stringify(prices.map((row) => (row.id === 'p' ? { ...row, multiplier: '2.8' } : row)));
    const fresh1 = readRules117({ ...SEED_SETTINGS, factors: freshFactors, pricingMode: 'independent' }, 2);
    const fresh2 = readRules117({
      ...SEED_SETTINGS,
      factors: JSON.stringify(prices.map((row) => {
        if (row.id === 'p') return { ...row, multiplier: '2.8' };
        if (row.id === 'm') return { ...row, multiplier: '1.9' };
        return row;
      })),
      pricingMode: 'independent',
    }, 3);
    const onSave = vi.fn(() => undefined);
    const container = await mount(createElement(Rules117, { valores: initial, onSave }));
    await act(async () => { propsOf(byTestId(container, 'rules-f0')!)!.onChange({ target: { value: '3' } }); });
    await act(async () => { propsOf(byTestId(container, 'rules-f1')!)!.onChange({ target: { value: '2.0' } }); });
    await rerender(createElement(Rules117, { valores: fresh1, onSave }));
    expect(byTestId(container, 'rules-conflict-factors')).toBeTruthy();
    await rerender(createElement(Rules117, { valores: fresh2, onSave }));
    expect(byTestId(container, 'rules-conflict-factors')).toBeTruthy();
    await click(container, 'rules-theirs-factors');
    expect(propsOf(byTestId(container, 'rules-f0'))?.value).toBe('2.8');
    expect(propsOf(byTestId(container, 'rules-f1'))?.value).toBe('1.9');
    expect(propsOf(byTestId(container, 'rules-f2'))?.value).toBe('1.75');
  });

  it('la pregunta de precios caduca si la fila ajena ya coincide con la mía', async () => {
    const prices = [
      { id: 'p', label: '+160 %', multiplier: '2.6', isBase: true, percent: '100', isPromo: false },
      { id: 'm', label: '+80 %', multiplier: '1.8', isBase: false, percent: '69.2308', isPromo: false },
      { id: 'l', label: '+75 %', multiplier: '1.75', isBase: false, percent: '67.3077', isPromo: true },
    ];
    const initial = readRules117({ ...SEED_SETTINGS, factors: JSON.stringify(prices), pricingMode: 'independent' }, 1);
    const fresh1 = readRules117({
      ...SEED_SETTINGS,
      factors: JSON.stringify(prices.map((row) => (row.id === 'p' ? { ...row, multiplier: '2.8' } : row))),
      pricingMode: 'independent',
    }, 2);
    const fresh2 = readRules117({
      ...SEED_SETTINGS,
      factors: JSON.stringify(prices.map((row) => (row.id === 'p' ? { ...row, multiplier: '3' } : row))),
      pricingMode: 'independent',
    }, 3);
    const onSave = vi.fn(() => undefined);
    const container = await mount(createElement(Rules117, { valores: initial, onSave }));
    await act(async () => { propsOf(byTestId(container, 'rules-f0')!)!.onChange({ target: { value: '3' } }); });
    await rerender(createElement(Rules117, { valores: fresh1, onSave }));
    expect(byTestId(container, 'rules-conflict-factors')).toBeTruthy();
    await rerender(createElement(Rules117, { valores: fresh2, onSave }));
    expect(byTestId(container, 'rules-conflict-factors')).toBeUndefined();
    expect(propsOf(byTestId(container, 'rules-save'))?.disabled).toBe(false);
  });

  it('enfoca el primer conflicto cada vez que llega un conflicto nuevo aunque ya hubiera otro', async () => {
    const initial = readRules117(SEED_SETTINGS, 1);
    const fresh2 = readRules117({ ...SEED_SETTINGS, depositPercent: 70 }, 2);
    const fresh3 = readRules117({ ...SEED_SETTINGS, depositPercent: 70, leadTimeHours: 120 }, 3);
    const onSave = vi.fn(() => undefined);
    const container = await mount(createElement(Rules117, { valores: initial, onSave }));
    await act(async () => { propsOf(byTestId(container, 'rules-advance')!)!.onChange({ target: { value: '60' } }); });
    await act(async () => { propsOf(byTestId(container, 'rules-days')!)!.onChange({ target: { value: '4' } }); });
    focused = null;
    await rerender(createElement(Rules117, { valores: fresh2, onSave }));
    expect(focused).toBe(byTestId(container, 'rules-conflict-advance'));

    focused = null;
    fakeDoc.activeElement = null;
    await rerender(createElement(Rules117, { valores: fresh3, onSave }));
    expect(byTestId(container, 'rules-conflict-days')).toBeTruthy();
    expect(focused).toBe(byTestId(container, 'rules-conflict-advance'));
  });

  it('quitar turno o zona enfoca el encabezado de la sección si no quedan conflictos y ofrece Deshacer', async () => {
    const initial = readRules117({
      ...SEED_SETTINGS,
      zones: JSON.stringify([{ id: 'z1', name: 'Centro', suggestedCents: 9000 }]),
    }, 1);
    const container = await mount(createElement(Rules117, {
      valores: initial,
      onSave: vi.fn(() => undefined),
    }));
    expect(propsOf(byTestId(container, 'rules-discard'))?.disabled).toBe(true);
    expect(propsOf(byTestId(container, 'rules-turn-remove0'))?.['aria-label']).toBe('Quitar turno Turno 1');
    expect(propsOf(byTestId(container, 'rules-zone-remove0'))?.['aria-label']).toBe('Quitar zona Centro');

    await click(container, 'rules-turn-remove0');
    expect(focused).toBe(byId(container, 'rules-turns-title'));
    expect(byTestId(container, 'rules-turn-undo')).toBeTruthy();
    expect(propsOf(byTestId(container, 'rules-turn0'))?.value).toBe('Turno 1 (lunes)');
    await click(container, 'rules-turn-undo');
    expect(propsOf(byTestId(container, 'rules-turn0'))?.value).toBe('Turno 1');

    await click(container, 'rules-zone-remove0');
    expect(focused).toBe(byId(container, 'rules-zones-title'));
    expect(byTestId(container, 'rules-zone-undo')).toBeTruthy();
    await click(container, 'rules-zone-undo');
    expect(propsOf(byTestId(container, 'rules-zone0'))?.value).toBe('Centro');
  });

  it('marca aria-invalid solo en la fila con el error y describe el grupo cuando el error es de la lista', async () => {
    const values = readRules117(SEED_SETTINGS, 1);
    const onSave = vi.fn(() => undefined);
    const container = await mount(createElement(Rules117, { valores: values, onSave }));
    await act(async () => { propsOf(byTestId(container, 'rules-turn1')!)!.onChange({ target: { value: 'Turno 1' } }); });
    await click(container, 'rules-save');
    expect(propsOf(byTestId(container, 'rules-turn0'))?.['aria-invalid']).toBeUndefined();
    expect(propsOf(byTestId(container, 'rules-turn1'))?.['aria-invalid']).toBe(true);
    expect(propsOf(byTestId(container, 'rules-turn1'))?.['aria-describedby']).toContain('rules-turn-error-1');
    expect(textOf(byId(container, 'rules-turn-error-1'))).toBe('Ya existe un turno con ese nombre.');

    await click(container, 'rules-turn-remove0');
    await click(container, 'rules-turn-remove0');
    await click(container, 'rules-turn-remove0');
    await click(container, 'rules-save');
    const turnsGroup = byTestId(container, 'rules-turns')!;
    expect(propsOf(turnsGroup)?.['aria-describedby']).toBe('rules-turns-error');
    expect(textOf(byId(container, 'rules-turns-error'))).toBe('Agrega al menos un turno.');
  });

  it('«Reglas guardadas» nunca se muestra junto a un conflicto', async () => {
    const values = readRules117(SEED_SETTINGS, 1);
    const onSave = vi.fn(async () => ({ status: 'saved' as const }));
    const container = await mount(createElement(Rules117, { valores: values, onSave }));
    await act(async () => { propsOf(byTestId(container, 'rules-advance')!)!.onChange({ target: { value: '60' } }); });
    await act(async () => {
      propsOf(byTestId(container, 'rules-save')!)!.onClick();
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(textOf(byTestId(container, 'rules-status'))).toBe('Reglas guardadas');
    // La confirmación también se ve junto a Guardar, sin repetirse para el lector de pantalla.
    expect(textOf(byTestId(container, 'rules-saved'))).toBe('Reglas guardadas');
    expect(propsOf(byTestId(container, 'rules-saved')!)!['aria-hidden']).toBe('true');
    await rerender(createElement(Rules117, {
      valores: values,
      onSave,
      conflicto: 'No se guardaron las reglas. Otra persona cambió estos datos.',
    }));
    expect(textOf(byTestId(container, 'rules-status'))).toBe('');
    expect(textOf(byTestId(container, 'rules-error'))).toContain('Otra persona cambió estos datos.');
  });

  it('al rebasar sin cambio de plazo cierra la confirmación sin avisar del plazo', async () => {
    const values = readRules117(SEED_SETTINGS, 1);
    const fresh = readRules117({ ...SEED_SETTINGS, depositPercent: 70 }, 2);
    const onSave = vi.fn(() => undefined);
    const container = await mount(createElement(Rules117, { valores: values, onSave }));
    await act(async () => { propsOf(byTestId(container, 'rules-retain')!)!.onChange({ target: { value: '10' } }); });
    await click(container, 'rules-save');
    expect(byTestId(container, 'rules-confirm-retain')).toBeTruthy();
    await rerender(createElement(Rules117, { valores: fresh, onSave }));
    expect(byTestId(container, 'rules-confirm-retain')).toBeUndefined();
    expect(textOf(byTestId(container, 'rules-error'))).toBe('');
    expect(textOf(byTestId(container, 'rules-status'))).toBe('');
  });

  it('al rebasar con cambio de plazo avisa y cierra la confirmación', async () => {
    const values = readRules117(SEED_SETTINGS, 1);
    const fresh = readRules117({ ...SEED_SETTINGS, retentionRecipientDays: 10 }, 2);
    const onSave = vi.fn(() => undefined);
    const container = await mount(createElement(Rules117, { valores: values, onSave }));
    await act(async () => { propsOf(byTestId(container, 'rules-retain')!)!.onChange({ target: { value: '10' } }); });
    await click(container, 'rules-save');
    expect(byTestId(container, 'rules-confirm-retain')).toBeTruthy();
    await rerender(createElement(Rules117, { valores: fresh, onSave }));
    expect(byTestId(container, 'rules-confirm-retain')).toBeUndefined();
    expect(textOf(byTestId(container, 'rules-error'))).toBe('Otra persona cambió el plazo; revísalo.');
    expect(textOf(byTestId(container, 'rules-status'))).toBe('');
  });

  it('las preguntas van junto a su fila, nombran la fila y bloquean Guardar con su causa', async () => {
    const values = readRules117({
      ...SEED_SETTINGS,
      zones: JSON.stringify([{ id: 'z1', name: 'Centro', suggestedCents: 9000 }]),
    }, 1);
    const preguntas = [{
      id: 7,
      text: 'En el otro teléfono dejaron Centro en $90.',
      theirs: 'Conservar la otra',
      mine: 'Usar la mía',
      row: { list: 'zones' as const, id: 'z1', kind: 'changed' as const },
    }];
    const container = await mount(createElement(Rules117, {
      valores: values,
      onSave: vi.fn(() => undefined),
      preguntas,
      onAnswer: vi.fn(),
    }));
    const question = byTestId(container, 'rules-question-7')!;
    const zones = byTestId(container, 'rules-zones')!;
    expect(question).toBeTruthy();
    expect(nodesOf(zones)).toContain(question);
    const all = nodesOf(container);
    expect(all.indexOf(question)).toBeGreaterThan(all.indexOf(byTestId(container, 'rules-zone0')!));
    expect(propsOf(byTestId(container, 'rules-answer-theirs-7'))?.['aria-label']).toBe('Conservar la otra: zona Centro');
    expect(propsOf(byTestId(container, 'rules-answer-mine-7'))?.['aria-label']).toBe('Usar la mía: zona Centro');
    expect(propsOf(byTestId(container, 'rules-save'))?.disabled).toBe(true);
    expect(textOf(byId(container, 'rules-save-cause'))).toBe('Responde las preguntas antes de guardar.');
    expect(liveRegions(container)).toHaveLength(1);
  });

  it('confirmar el plazo no deja el foco en Guardar deshabilitado y lo pasa al encabezado', async () => {
    const values = readRules117(SEED_SETTINGS, 1);
    const onSave = vi.fn(() => new Promise<never>(() => {}));
    const container = await mount(createElement(Rules117, { valores: values, onSave }));
    await act(async () => {
      propsOf(byTestId(container, 'rules-retain')!)!.onChange({ target: { value: '10' } });
    });
    const save = byTestId(container, 'rules-save')!;
    await act(async () => {
      save.focus?.();
      propsOf(save)!.onClick();
    });
    expect(byTestId(container, 'rules-confirm-retain')).toBeTruthy();
    await click(container, 'rules-confirm-retain');
    expect(focused).toBe(byId(container, 'rulesDeliveryTitle'));
    expect(focused).not.toBe(fakeDoc.body);
  });

  it('en solo lectura Guardar explica la causa y el foco no queda en body', async () => {
    const values = readRules117(SEED_SETTINGS, 1);
    const container = await mount(createElement(Rules117, {
      valores: values,
      onSave: vi.fn(() => undefined),
      readOnly: true,
    }));
    expect(textOf(byId(container, 'rules-save-cause'))).toBe('Solo lectura: no puedes cambiar reglas.');
    expect(propsOf(byTestId(container, 'rules-save'))?.disabled).toBe(true);
  });

  it('al fallar Guardar escribe el error en la única región viva y enfoca el campo o el mensaje', async () => {
    const values = readRules117(SEED_SETTINGS, 1);
    const onSave = vi.fn(async () => { throw new Error('Sin conexión.'); });
    const container = await mount(createElement(Rules117, { valores: values, onSave }));
    await act(async () => { propsOf(byTestId(container, 'rules-advance')!)!.onChange({ target: { value: 'abc' } }); });
    await act(async () => {
      propsOf(byTestId(container, 'rules-save')!)!.onClick();
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(liveRegions(container)).toHaveLength(1);
    expect(textOf(byTestId(container, 'rules-error'))).toContain('Escribe un anticipo entero de 0 a 100.');
    expect(textOf(byTestId(container, 'rules-status'))).toBe('');
    expect(focused).toBe(byTestId(container, 'rules-advance'));
    expect(focused).not.toBe(fakeDoc.body);

    await act(async () => { propsOf(byTestId(container, 'rules-advance')!)!.onChange({ target: { value: '60' } }); });
    await act(async () => {
      propsOf(byTestId(container, 'rules-save')!)!.onClick();
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(textOf(byTestId(container, 'rules-error'))).toBe('Sin conexión.');
    expect(textOf(byTestId(container, 'rules-status'))).toBe('');
    expect(focused).toBe(byTestId(container, 'rules-error'));
    expect(propsOf(focused ?? undefined)?.tabIndex).toBe(-1);
    expect(focused).not.toBe(fakeDoc.body);
  });

  it('al confirmar Descartar cambios el foco va al encabezado de la pantalla', async () => {
    const values = readRules117(SEED_SETTINGS, 1);
    const onSave = vi.fn(() => undefined);
    const container = await mount(createElement(Rules117, { valores: values, onSave }));
    await act(async () => { propsOf(byTestId(container, 'rules-advance')!)!.onChange({ target: { value: '60' } }); });
    const discard = byTestId(container, 'rules-discard')!;
    await act(async () => {
      discard.focus?.();
      propsOf(discard)!.onClick();
    });
    expect(byTestId(container, 'rules-confirm-discard')).toBeTruthy();
    await click(container, 'rules-confirm-discard');
    expect(focused).toBe(byTestId(container, 'rules-title'));
    expect(focused).not.toBe(fakeDoc.body);
  });

  it('al responder una pregunta pasa el foco a la siguiente o a la fila respondida', async () => {
    const values = readRules117({
      ...SEED_SETTINGS,
      zones: JSON.stringify([{ id: 'z1', name: 'Centro', suggestedCents: 9000 }]),
    }, 1);
    const pregunta = (id: number) => ({
      id,
      text: `Pregunta ${id}`,
      theirs: 'Conservar la otra',
      mine: 'Usar la mía',
      row: { list: 'zones' as const, id: 'z1', kind: 'changed' as const },
    });
    const onAnswer = vi.fn(async () => undefined);
    const container = await mount(createElement(Rules117, {
      valores: values,
      onSave: vi.fn(() => undefined),
      preguntas: [pregunta(7), pregunta(8)],
      onAnswer,
    }));
    await act(async () => {
      propsOf(byTestId(container, 'rules-answer-theirs-7'))!.onClick();
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(focused).toBe(byTestId(container, 'rules-question-8'));

    await rerender(createElement(Rules117, {
      valores: values,
      onSave: vi.fn(() => undefined),
      preguntas: [pregunta(8)],
      onAnswer,
    }));
    await act(async () => {
      propsOf(byTestId(container, 'rules-answer-theirs-8'))!.onClick();
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(focused).toBe(byTestId(container, 'rules-zone0'));
    expect(focused).not.toBe(fakeDoc.body);
  });

  it('una pregunta de lista llena lleva aria-label y quitar una fila vacía se anuncia por la región viva', async () => {
    const values = readRules117({
      ...SEED_SETTINGS,
      zones: JSON.stringify([{ id: 'z1', name: 'Centro', suggestedCents: 9000 }]),
    }, 1);
    const container = await mount(createElement(Rules117, {
      valores: values,
      onSave: vi.fn(() => undefined),
      preguntas: [{
        id: 9,
        text: 'En el otro teléfono llenaron la lista de zonas y tu cambio no cupo.',
        theirs: 'Entendido',
        mine: '',
        row: { list: 'zones' as const, id: '', kind: 'changed' as const },
      }],
      onAnswer: vi.fn(),
    }));
    expect(propsOf(byTestId(container, 'rules-answer-theirs-9'))?.['aria-label']).toBe('Entendido: lista de zonas llena');

    await act(async () => { propsOf(byTestId(container, 'rules-turn0')!)!.onChange({ target: { value: '' } }); });
    expect(propsOf(byTestId(container, 'rules-turn-remove0'))?.['aria-label']).toBe('Quitar turno sin nombre 1');
    await click(container, 'rules-turn-remove0');
    expect(textOf(byTestId(container, 'rules-status'))).toContain('Se quitó el turno sin nombre 1. Puedes deshacerlo con el botón Deshacer.');
    expect(textOf(byTestId(container, 'rules-turn-undo-notice'))).toContain('Se quitó el turno sin nombre 1.');
    expect(liveRegions(container)).toHaveLength(1);
  });
});
