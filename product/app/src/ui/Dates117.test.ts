import { act, createElement, type ReactNode } from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { defaultDates547 } from '../../../shared/src/domain/dates117';
import { DeliveryRefusedError, type DeliveryQuestion } from '../../../shared/src/protocol/delivery-sync';
import type { Calendar547 } from '../order/dateStore117';
import { Dates117 } from './Dates117.web';
import { dateStyle117 } from './dateStyle117';

type NodeT = Record<string, any>;

function makeNode(nodeType: number, tagName = ''): NodeT {
  const node: NodeT = {
    nodeType, tagName, childNodes: [], style: {}, namespaceURI: 'http://www.w3.org/1999/xhtml',
    ownerDocument: null, parentNode: null, attributes: {}, nodeValue: nodeType === 3 ? '' : null,
    get textContent(): string {
      if (node.nodeType === 3) return String(node.nodeValue ?? '');
      return node.childNodes.map((child: NodeT) => child.textContent).join('');
    },
    set textContent(value: string) {
      if (node.nodeType === 3) {
        node.nodeValue = String(value);
        return;
      }
      for (const child of node.childNodes) child.parentNode = null;
      node.childNodes = [];
      if (value !== '' && value != null) {
        const text = makeNode(3);
        text.nodeValue = String(value);
        text.ownerDocument = node.ownerDocument;
        text.parentNode = node;
        node.childNodes.push(text);
      }
    },
    appendChild(child: NodeT) { child.parentNode = node; node.childNodes.push(child); return child; },
    insertBefore(child: NodeT, before: NodeT | null) {
      child.parentNode = node;
      const at = before ? node.childNodes.indexOf(before) : -1;
      if (at >= 0) node.childNodes.splice(at, 0, child); else node.childNodes.push(child);
      return child;
    },
    removeChild(child: NodeT) {
      const at = node.childNodes.indexOf(child);
      if (at >= 0) node.childNodes.splice(at, 1);
      child.parentNode = null;
      return child;
    },
    addEventListener() {}, removeEventListener() {},
    setAttribute(name: string, value: unknown) { node.attributes[name] = String(value); node[name] = value; },
    getAttribute(name: string) { return node.attributes[name] ?? null; },
    removeAttribute(name: string) { delete node.attributes[name]; delete node[name]; },
    querySelector() { return null; },
    focus() {}, scrollIntoView() {},
  };
  return node;
}

const fakeDoc: NodeT = {
  nodeType: 9, activeElement: null, addEventListener() {}, removeEventListener() {},
  querySelector() { return null; },
  createElement: (tag: string) => Object.assign(makeNode(1, tag.toUpperCase()), { ownerDocument: fakeDoc }),
  createElementNS: (_ns: string, tag: string) => Object.assign(makeNode(1, tag.toUpperCase()), { ownerDocument: fakeDoc }),
  createTextNode: (text = '') => Object.assign(makeNode(3), { ownerDocument: fakeDoc, nodeValue: String(text) }),
  createComment: (text = '') => Object.assign(makeNode(8), { ownerDocument: fakeDoc, nodeValue: String(text) }),
};

const globals = globalThis as Record<string, unknown>;
const previous = { act: globals.IS_REACT_ACT_ENVIRONMENT, document: globals.document, window: globals.window };
let createRoot: (target: unknown) => { render(node: ReactNode): void; unmount(): void };
let root: { render(node: ReactNode): void; unmount(): void } | null = null;
let container: NodeT;

beforeAll(async () => {
  globals.IS_REACT_ACT_ENVIRONMENT = true;
  globals.document = fakeDoc;
  globals.window = { document: fakeDoc, HTMLIFrameElement: function FakeIframe() {} };
  const clientModule: string = 'react-dom/client';
  ({ createRoot } = await import(clientModule));
});

afterAll(() => {
  globals.IS_REACT_ACT_ENVIRONMENT = previous.act;
  globals.document = previous.document;
  globals.window = previous.window;
});

afterEach(async () => {
  if (root) await act(async () => root?.unmount());
  root = null;
});

const settle = async () => {
  for (let round = 0; round < 20; round += 1) await act(async () => { await Promise.resolve(); });
};

function walk(node: NodeT, visit: (node: NodeT) => void): void {
  visit(node);
  for (const child of node.childNodes) walk(child, visit);
}

function reactProps(node: NodeT): Record<string, any> | null {
  const key = Object.keys(node).find((name) => name.startsWith('__reactProps$'));
  return key ? node[key] as Record<string, any> : null;
}

const calendar: Calendar547 = {
  dates: {
    ...defaultDates547(),
    promos: [{ id: 'promo-p', name: 'Promo P', from: '2026-12-01', to: '2026-12-31', pct: '10' }],
  },
  closed: [],
};

const question: DeliveryQuestion = {
  id: 777,
  conflict: {
    kind: 'dates', field: 'dates117', list: 'promos', id: 'promo-p', label: 'Promo P',
    theirs: { id: 'promo-p', name: 'Promo de A', from: '2026-12-01', to: '2026-12-31', pct: '10' },
    mine: { id: 'promo-p', name: 'Promo de B', from: '2026-12-01', to: '2026-12-31', pct: '10' },
  },
  restore: null,
  fields: { dates117: '{}' },
};

async function mountDates(
  answer = vi.fn(async () => undefined),
  questions: DeliveryQuestion[] = [question],
  options: {
    calendar?: Calendar547;
    save?: (base: Calendar547, next: Calendar547) => Promise<Calendar547>;
  } = {},
) {
  const loaded = options.calendar ?? calendar;
  const load = vi.fn(async () => loaded);
  const save = options.save ?? (async (_base: Calendar547, next: Calendar547) => next);
  container = Object.assign(makeNode(1, 'DIV'), { ownerDocument: fakeDoc });
  root = createRoot(container);
  await act(async () => {
    root?.render(createElement(Dates117, {
      today: '2026-12-18',
      canEdit: true,
      load,
      save,
      back() {},
      newId: () => 'nuevo-ficticio',
      alertsOnly: false,
      openDates() {},
      questions,
      answer,
    }));
  });
  await settle();
  return { answer, load, save };
}

function buttons(): NodeT[] {
  const found: NodeT[] = [];
  walk(container, (node) => {
    if (node.nodeType === 1 && node.tagName === 'BUTTON') found.push(node);
  });
  return found;
}

describe('Dates117: preguntas de los dos teléfonos', () => {
  it('muestra solo la pregunta de fechas arriba de su sección, con anuncio cortés y botones de 48 px', async () => {
    await mountDates();
    const text = container.textContent as string;
    const questionAt = text.indexOf('En el otro teléfono cambió Promo P.');
    const sectionAt = text.indexOf('Promociones');
    expect(questionAt).toBeGreaterThan(-1);
    expect(sectionAt).toBeGreaterThan(questionAt);

    const alerts: NodeT[] = [];
    const loud: NodeT[] = [];
    walk(container, (node) => {
      if (node.nodeType !== 1) return;
      if (node.getAttribute('role') === 'status' || node.role === 'status') alerts.push(node);
      if (node.getAttribute('role') === 'alert' || node.role === 'alert') loud.push(node);
    });
    const classOf = (node: NodeT): string => String(node.className ?? node.getAttribute('class') ?? node.attributes?.class ?? '');
    const alert = alerts.find((node) => String(node.textContent).includes('En el otro teléfono cambió Promo P.'));
    expect(alert).toBeTruthy();
    expect(classOf(alert!)).toContain('warn');
    expect(alert!.getAttribute('aria-live')).toBe('polite');
    expect(loud.some((node) => String(node.textContent).includes('En el otro teléfono cambió Promo P.'))).toBe(false);

    const theirs = buttons().find((node) => node.textContent.trim() === 'Conservar la otra');
    const mine = buttons().find((node) => node.textContent.trim() === 'Usar la mía');
    expect(theirs).toBeTruthy();
    expect(mine).toBeTruthy();
    expect(classOf(theirs!)).toContain('link');
    expect(classOf(mine!)).toContain('link');
    expect(dateStyle117).toContain('.dates547 .datesQuestion547 .link{min-height:48px');
    expect(dateStyle117).toContain('.dates547 section.panel~section.panel{');
    expect(dateStyle117).not.toContain('section.panel+section.panel');
  });

  it('muestra la pregunta de lista llena de días sin envío con su texto y «Entendido»', async () => {
    const fullQuestion: DeliveryQuestion = {
      id: 778,
      conflict: { kind: 'full', op: { kind: 'date-add', date: '2027-01-01' }, list: 'noDeliveryDates' },
      restore: null,
    };
    const { answer } = await mountDates(vi.fn(async () => undefined), [fullQuestion]);
    const text = container.textContent as string;
    expect(text).toContain('En el otro teléfono llenaron la lista de fechas sin envío y tu cambio no cupo.');
    const ok = buttons().find((node) => node.textContent.trim() === 'Entendido');
    expect(ok).toBeTruthy();
    expect(buttons().some((node) => node.textContent.trim() === 'Usar la mía')).toBe(false);
    // The question lives inside its own section, above the heading and content it belongs to.
    let daysSection: NodeT | null = null;
    walk(container, (node) => {
      if (node.nodeType === 1 && node.tagName === 'SECTION' && String(node.textContent).includes('Días sin envío')) daysSection = node;
    });
    expect(daysSection).toBeTruthy();
    const sectionText = String((daysSection as unknown as NodeT).textContent);
    expect(sectionText.indexOf('En el otro teléfono llenaron la lista de fechas sin envío y tu cambio no cupo.'))
      .toBeLessThan(sectionText.indexOf('Días sin envío'));
    await act(async () => { await reactProps(ok!)!.onClick({ preventDefault() {}, stopPropagation() {} }); });
    await settle();
    expect(answer).toHaveBeenCalledWith(778, 'theirs');
  });

  it('muestra el rechazo del tope de 30 fechas con su texto y no un error crudo', async () => {
    const withClosed: Calendar547 = { ...calendar, closed: ['2026-12-24'] };
    const save = vi.fn(async () => {
      throw new DeliveryRefusedError('Tienes 30 fechas propias; quita una para recuperar esta.');
    });
    await mountDates(vi.fn(async () => undefined), [], { calendar: withClosed, save });
    const remove = buttons().find((node) => node.getAttribute('data-testid') === 'dates-remove-closed');
    expect(remove).toBeTruthy();
    await act(async () => { await reactProps(remove!)!.onClick({ preventDefault() {}, stopPropagation() {} }); });
    await settle();
    const text = container.textContent as string;
    expect(text).toContain('Tienes 30 fechas propias; quita una para recuperar esta.');
    expect(text).not.toContain('No se pudo guardar. Intenta de nuevo.');
  });

  it('en un fallo sin texto para la florista no muestra el mensaje crudo', async () => {
    const withClosed: Calendar547 = { ...calendar, closed: ['2026-12-24'] };
    const save = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    });
    await mountDates(vi.fn(async () => undefined), [], { calendar: withClosed, save });
    const remove = buttons().find((node) => node.getAttribute('data-testid') === 'dates-remove-closed');
    await act(async () => { await reactProps(remove!)!.onClick({ preventDefault() {}, stopPropagation() {} }); });
    await settle();
    const text = container.textContent as string;
    expect(text).toContain('No se pudo guardar. Intenta de nuevo.');
    expect(text).not.toContain('Failed to fetch');
  });

  it('avisa cuando una pregunta caduca en vez de perderla sin decir nada', async () => {
    await mountDates(vi.fn(async () => undefined), [question]);
    expect(container.textContent).toContain('En el otro teléfono cambió Promo P.');
    await act(async () => {
      root?.render(createElement(Dates117, {
        today: '2026-12-18',
        canEdit: true,
        load: vi.fn(async () => calendar),
        save: async (_base: Calendar547, next: Calendar547) => next,
        back() {},
        newId: () => 'nuevo-ficticio',
        alertsOnly: false,
        openDates() {},
        questions: [],
        answer: vi.fn(async () => undefined),
      }));
    });
    await settle();
    const text = container.textContent as string;
    expect(text).toContain('Ya no aplica la pregunta sobre Promo P: la lista cambió.');
    let expired: NodeT | null = null;
    walk(container, (node) => {
      if (node.nodeType === 1 && node.getAttribute('data-testid') === 'dates-expired') expired = node;
    });
    expect(expired).toBeTruthy();
  });

  it('conecta answerDeliveryQuestion: «Usar la mía» y «Conservar la otra» llaman con el id y la respuesta', async () => {
    const { answer, load } = await mountDates();
    const alerts = buttons();
    const mine = alerts.find((node) => node.textContent.trim() === 'Usar la mía')!;
    const theirs = alerts.find((node) => node.textContent.trim() === 'Conservar la otra')!;
    await act(async () => { await reactProps(mine)!.onClick({ preventDefault() {}, stopPropagation() {} }); });
    await settle();
    expect(answer).toHaveBeenCalledWith(777, 'mine');
    expect(load.mock.calls.length).toBeGreaterThanOrEqual(2);

    answer.mockClear();
    await act(async () => { await reactProps(theirs)!.onClick({ preventDefault() {}, stopPropagation() {} }); });
    await settle();
    expect(answer).toHaveBeenCalledWith(777, 'theirs');
  });
  it('con preguntas de fechas especiales el resumen las cuenta y la sección se abre sola', async () => {
    const annualQuestion: DeliveryQuestion = {
      id: 779,
      conflict: {
        kind: 'dates', field: 'dates117', list: 'annual', id: 'navidad', label: 'Navidad',
        theirs: { id: 'navidad', name: 'Navidad', m: 12, d: 25, lead: 10, on: true, custom: false },
        mine: { id: 'navidad', name: 'Navidad', m: 12, d: 25, lead: 3, on: true, custom: false },
      },
      restore: null,
    };
    const enabledQuestion: DeliveryQuestion = {
      id: 780,
      conflict: { kind: 'dates', field: 'dates117', list: 'enabled', id: 'enabled', label: 'Avisos anuales', theirs: false, mine: true, noBase: true },
      restore: null,
    };
    await mountDates(vi.fn(async () => undefined), [annualQuestion, enabledQuestion]);
    let details: NodeT | null = null;
    let summary: NodeT | null = null;
    walk(container, (node) => {
      if (node.nodeType === 1 && node.tagName === 'DETAILS') details = node;
      if (node.nodeType === 1 && node.tagName === 'SUMMARY') summary = node;
    });
    expect(details).toBeTruthy();
    expect((details as unknown as NodeT).open).toBe(true);
    expect(String((summary as unknown as NodeT).textContent)).toContain('2 preguntas del otro teléfono');
    expect(container.textContent).toContain('Los avisos anuales están apagados en el otro teléfono y encendidos en este.');
    expect(dateStyle117).toContain('.dates547 .annual summary .annualPending547{');

    // Closed again by her, it stays closed until another question arrives.
    (details as unknown as NodeT).open = false;
    const third: DeliveryQuestion = { ...annualQuestion, id: 781, conflict: { ...annualQuestion.conflict, id: 'valentin', label: 'San Valentín' } as DeliveryQuestion['conflict'] };
    await act(async () => {
      root?.render(createElement(Dates117, {
        today: '2026-12-18', canEdit: true, load: vi.fn(async () => calendar), save: async (_base: Calendar547, next: Calendar547) => next,
        back() {}, newId: () => 'nuevo-ficticio', alertsOnly: false, openDates() {},
        questions: [annualQuestion, enabledQuestion, third], answer: vi.fn(async () => undefined),
      }));
    });
    await settle();
    expect((details as unknown as NodeT).open).toBe(true);
    expect(String((summary as unknown as NodeT).textContent)).toContain('3 preguntas del otro teléfono');
  });

  it('sin preguntas de fechas especiales el resumen no muestra aviso', async () => {
    await mountDates(vi.fn(async () => undefined), [question]);
    let summary: NodeT | null = null;
    walk(container, (node) => {
      if (node.nodeType === 1 && node.tagName === 'SUMMARY') summary = node;
    });
    expect(String((summary as unknown as NodeT).textContent)).not.toContain('pregunta');
  });

  it('la región viva lee solo lo nuevo y nombra la pregunta que ya no aplica', async () => {
    const other: DeliveryQuestion = {
      id: 782,
      conflict: { kind: 'dates', field: 'noDeliveryDates', id: '2027-01-05', label: '2027-01-05', theirs: true, mine: false, noBase: true },
      restore: null,
    };
    await mountDates(vi.fn(async () => undefined), [question]);
    const live = (): string => {
      let found = '';
      walk(container, (node) => {
        if (node.nodeType === 1 && node.getAttribute('data-testid') === 'dates-live') found = String(node.textContent);
      });
      return found;
    };
    expect(live()).toBe('En el otro teléfono cambió Promo P.');
    const rerender = async (questions: DeliveryQuestion[]) => {
      await act(async () => {
        root?.render(createElement(Dates117, {
          today: '2026-12-18', canEdit: true, load: vi.fn(async () => calendar), save: async (_base: Calendar547, next: Calendar547) => next,
          back() {}, newId: () => 'nuevo-ficticio', alertsOnly: false, openDates() {}, questions, answer: vi.fn(async () => undefined),
        }));
      });
      await settle();
    };
    await rerender([question, other]);
    expect(live()).toBe('El 5 de enero es día sin envío en el otro teléfono y en este no.');
    await rerender([other]);
    expect(live()).toBe('Ya no aplica la pregunta sobre Promo P: la lista cambió.');
    expect(container.textContent).toContain('El 5 de enero es día sin envío en el otro teléfono y en este no.');
  });
});
