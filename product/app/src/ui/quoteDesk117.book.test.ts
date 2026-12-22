// #597 (P-122 A-R2 + S1-R2) · El escritorio de cotizar recibe «Apartar pedido», «Volver» y la barra desde el borrador
// sin el aviso falso «Esta función aún no está disponible.». Datos ficticios; los componentes de pantalla son dobles.
// #635 · P-132: también se prueba el descarte reversible desde Opciones de cotización.
import { createRequire } from 'node:module';
import { act, createElement, useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeScreen } from './mountedDom';
import type { Fields, Operation, RemoteRecord } from '../../../shared/src/protocol/types';
import { NetworkError, SyncEngine, type Transport } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { pairedFields117 } from '../../../shared/src/domain/paired-quote117';
import type { Pair117, Part117 } from '../../../shared/src/domain/quote-options117';
import type { Catalog117 } from '../quote/openEditor117';

type Props = Record<string, any>;
const ui = vi.hoisted(() => ({
  workspace: null as Props | null,
  list: null as Props | null,
  answer: null as Props | null,
  review: null as Props | null,
  frame: null as Props | null,
  leave: null as Props | null,
  panel: null as Props | null,
  alert: null as string | null,
  buttons: {} as Record<string, Props>,
  texts: [] as string[],
  seen: new Set<string>(),
  clear() {
    this.workspace = null;
    this.list = null;
    this.answer = null;
    this.review = null;
    this.frame = null;
    this.leave = null;
    this.panel = null;
    this.alert = null;
    this.buttons = {};
    this.texts = [];
    this.seen = new Set<string>();
  },
}));
const book = vi.hoisted(() => ({
  accept: null as null | ((...args: unknown[]) => Promise<unknown>),
  undo: null as null | ((...args: unknown[]) => Promise<unknown>),
  reopen: null as null | ((...args: unknown[]) => Promise<unknown>),
}));

vi.mock('react-native', () => {
  const textOf = (node: unknown): string => Array.isArray(node)
    ? node.map(textOf).join('')
    : typeof node === 'string' || typeof node === 'number' ? String(node) : '';
  return {
    Platform: { OS: 'web' },
    StyleSheet: { create: (styles: Props) => styles },
    useWindowDimensions: () => ({ width: 360, height: 800, fontScale: 1 }),
    Text: ({ children }: Props) => { ui.texts.push(textOf(children)); return null; },
    Pressable: (props: Props) => {
      if (props.testID) { ui.buttons[props.testID] = props; ui.seen.add(props.testID); }
      return typeof props.children === 'function' ? props.children({ pressed: false }) : props.children ?? null;
    },
    View: ({ children, accessibilityRole, accessibilityLabel, testID }: Props) => {
      if (accessibilityRole === 'alert') ui.alert = accessibilityLabel;
      if (testID) ui.seen.add(testID);
      if (testID === 'quote-menu-117' || accessibilityLabel === 'Opciones de cotización') {
        ui.panel = { testID, accessibilityLabel };
      }
      return children ?? null;
    },
  };
});
vi.mock('./sheet', () => ({ Modal: ({ children }: Props) => children ?? null }));
vi.mock('expo-font', () => ({ useFonts: () => [true] }));
vi.mock('../shell/reviewFactory117', () => ({
  sameReviewScope117: (a: Props, pa: Props, b: Props, pb: Props) => a.data.workshop === b.data.workshop
    && a.data.sessionKey === b.data.sessionKey && pa.deps.store === pb.deps.store && pa.deps.author === pb.deps.author,
}));
vi.mock('./QuoteWorkspace117', () => ({ QuoteWorkspace117: (props: Props) => { ui.workspace = props; return null; } }));
vi.mock('./DraftList117', () => ({ DraftList117: (props: Props) => { ui.list = props; return null; } }));
vi.mock('./Answer117', () => ({ Answer117: (props: Props) => { ui.answer = props; return null; } }));
vi.mock('./ReviewQuote117', () => ({ ReviewQuote117: (props: Props) => { ui.review = props; return null; } }));
vi.mock('./LeaveSheet117', () => ({ LeaveSheet117: (props: Props) => { ui.leave = props; return null; } }));
vi.mock('./WorkshopFrame117', () => ({ WorkshopFrame117: (props: Props) => { ui.frame = props; return props.children ?? null; } }));
vi.mock('../quote/listDrafts117', () => ({ listDrafts117: async () => [] }));
vi.mock('../quote/saveWorkspace117', () => ({
  saveWorkspace117: async () => null,
  reopenWorkspace117: (...args: unknown[]) => book.reopen!(...args),
}));
vi.mock('../quote/saveEditor117', () => ({ loadSentBase117: async () => null }));
vi.mock('../quote/bookFromEditor117', () => ({
  acceptFromEditor117: (...args: unknown[]) => book.accept!(...args),
  undoFromEditor117: (...args: unknown[]) => book.undo!(...args),
}));

import {
  QuoteDesk117,
  createQuoteDeskDiscard117Port,
  discardQuoteDeskDraft117,
  quoteDeskDiscard117Enabled,
  readQuoteDeskDiscard117,
  restoreQuoteDeskDraft117,
  type QuoteDeskDiscard117Runner,
} from './QuoteDesk117';

// QuoteDesk117 pide sus fuentes con require('…ttf'); en Node basta un número como el que da Metro.
(createRequire(import.meta.url) as unknown as { extensions: Record<string, (module: { exports: unknown }) => void> }).extensions['.ttf'] = (module) => { module.exports = 1; };

const screen = fakeScreen(() => ui.clear());
const SAVED = 'Borrador guardado en Mis cotizaciones';

const ctx = { key: 'ctx-1', data: { workshop: 'taller-ficticio', sessionKey: 'scope-1' } };
const port = { deps: { store: {}, engine: {}, author: 'uid-ficticio', now: () => '2026-12-19T10:00:00.000Z' }, current: () => true };
/** Una opción nueva sin tocar, con la forma real de Part117. */
const blank = { id: 'op-2', model: null, size: null, recipe: { rows: [] as unknown[] }, intent: { kind: 'auto' }, status: 'ready', description: '', photoKey: null };
const scope = (option: string, part: Props = blank) => ({ pair: { scope: { proposal: 'propuesta-1', option }, parts: [part], budget: null }, typed: new Map() });
const editing = { ctx, page: 'editor', binding: scope('op-2'), entry: 'cero', dialog: null, undo: null };
const saved = { state: { ...editing, binding: scope('op-2') }, base: { revision: 2 }, status: 'local' };
const accepted = { revision: 4, sent117: '{}' };
const reopened = { state: { ...editing, binding: scope('op-2'), job: 'reabierto' }, base: { revision: 6 }, status: 'local' };
/** Un borrador con algo escrito: salir sin guardar lo perdería. */
const written = { ...editing, binding: scope('op-2', { ...blank, recipe: { rows: [{ id: 'r' }] } }) };

type World = {
  canOrders?: boolean;
  commit?: unknown;
  canBook117?: boolean;
  initialList?: boolean;
  presetClient?: string;
  port?: unknown;
  discardPort?: unknown;
  nextId?: () => string;
  locked?: boolean;
  canSaveModel117?: boolean;
};

function world(patch: World = {}) {
  const onHandoff = vi.fn();
  const commit = vi.fn(async () => (patch.commit !== undefined ? patch.commit : saved));
  const factory = vi.fn((proposal: string, base: unknown) => ({
    port, ctx, proposal, base, photos: {}, night: false, big: false,
    current: () => true,
    canWrite: (permission: string | null) => permission !== 'pedidos' || patch.canOrders !== false,
    reserve: async () => null,
    write: async () => null,
    close: () => {},
  }));
  const props = {
    ctx, port, commit, reviewFactory: factory, onHandoff, locked: patch.locked ?? false, night: false, reducedMotion: false, textScale: 1,
    accountName: null, alerts: 0, late: 0,
    ...(patch.canBook117 !== undefined ? { canBook117: patch.canBook117 } : {}),
    ...(patch.initialList ? { initialList: true } : {}),
    ...(patch.presetClient !== undefined ? { presetClient: patch.presetClient } : {}),
    ...(patch.port !== undefined ? { port: patch.port } : {}),
    ...(patch.discardPort !== undefined ? { discardPort: patch.discardPort } : {}),
    ...(patch.nextId !== undefined ? { nextId: patch.nextId } : {}),
    ...(patch.canSaveModel117 !== undefined ? { canSaveModel117: patch.canSaveModel117 } : {}),
  };
  return { props, onHandoff, commit, factory };
}

async function settle(): Promise<void> {
  for (let i = 0; i < 6; i += 1) await act(async () => { await Promise.resolve(); });
  await screen.redraw();
}

async function send(handoff: Props): Promise<void> {
  await act(async () => { ui.workspace!.onDesk(handoff, () => handoff.state); });
  await settle();
}

const editor = (kind: string, value?: string, state: Props = editing) => ({ input: { kind: 'editor', event: value === undefined ? { kind } : { kind, value } }, state });
const tab = (target: string, state: Props = editing) => ({ input: { kind: 'navigation', target }, state });

async function mount(patch: World = {}) {
  const made = world(patch);
  await screen.mount(() => createElement(QuoteDesk117, made.props as never));
  await settle();
  if (!patch.initialList) expect(ui.workspace).not.toBeNull();
  return made;
}

beforeEach(() => {
  book.accept = vi.fn(async () => ({ kind: 'booked', base: accepted }));
  book.undo = vi.fn(async () => 'draft');
  book.reopen = vi.fn(async () => reopened);
});

describe('QuoteDesk117 · «Apartar pedido» desde el borrador (#597)', () => {
  it('guarda, anota enviada y aceptada en la opción que se ve y abre Apartar diciendo cuál opción', async () => {
    const { onHandoff, commit, factory } = await mount();
    await send(editor('book', 'Opción 2 · Brisa · Normal'));
    expect(commit).toHaveBeenCalledTimes(1);
    expect(factory).toHaveBeenCalledWith('propuesta-1', saved.base, expect.any(Function), expect.any(Function));
    expect(book.accept).toHaveBeenCalledWith(expect.objectContaining({ proposal: 'propuesta-1', base: saved.base }), 'op-2', expect.any(Function));
    expect(onHandoff).not.toHaveBeenCalled();
    expect(ui.answer).not.toBeNull();
    expect(ui.answer!.base).toBe(accepted);
    expect(typeof ui.answer!.fromEditor117?.back).toBe('function');
    expect(ui.answer!.fromEditor117?.label).toBe('Opción 2 · Brisa · Normal');
    expect(ui.workspace).toBeNull();
  });

  it('sin permiso de pedidos no guarda ni anota nada', async () => {
    const { onHandoff, commit } = await mount({ canBook117: false });
    expect(ui.workspace?.canBook117).toBe(false);
    await send(editor('book'));
    expect(commit).not.toHaveBeenCalled();
    expect(book.accept).not.toHaveBeenCalled();
    expect(onHandoff).not.toHaveBeenCalled();
    expect(ui.alert).toBe('Tu cuenta no puede apartar pedidos.');
  });

  it('si la fábrica niega pedidos después de guardar tampoco anota nada', async () => {
    await mount({ canOrders: false });
    await send(editor('book'));
    expect(book.accept).not.toHaveBeenCalled();
    expect(ui.answer).toBeNull();
    expect(ui.workspace?.initialEditor).toBe(saved.state);
    expect(ui.alert).toBe('Tu cuenta no puede apartar pedidos.');
  });

  it('si no se pudo anotar se queda en el mismo borrador con un aviso para reintentar', async () => {
    book.accept = vi.fn(async () => ({ kind: 'draft' }));
    await mount();
    await send(editor('book'));
    expect(ui.answer).toBeNull();
    expect(ui.workspace?.initialEditor).toBe(saved.state);
    expect(book.reopen).not.toHaveBeenCalled();
    expect(ui.alert).toBe('No se pudo apartar. Vuelve a intentarlo.');
  });

  it('«Volver» en Apartar deshace la aceptación y el envío y reabre el borrador', async () => {
    await mount();
    await send(editor('book'));
    const latest = { revision: 5, sent117: '{}' };
    await act(async () => { ui.answer!.fromEditor117.back(latest); });
    await settle();
    expect(book.undo).toHaveBeenCalledWith(expect.objectContaining({ proposal: 'propuesta-1', base: latest }), latest);
    expect(book.reopen).toHaveBeenCalledWith(port, ctx, 'propuesta-1');
    expect(ui.answer).toBeNull();
    expect(ui.workspace?.initialEditor).toBe(reopened.state);
  });

  it('«Volver» en Apartar que no puede deshacer abre Mis cotizaciones en «Falta apartar» y lo dice', async () => {
    book.undo = vi.fn(async () => 'accepted');
    await mount();
    await send(editor('book'));
    await act(async () => { ui.answer!.fromEditor117.back(accepted); });
    await settle();
    expect(book.reopen).not.toHaveBeenCalled();
    expect(ui.answer).toBeNull();
    expect(ui.list).toEqual(expect.objectContaining({ waiting: false, filter: 'Falta apartar' }));
    expect(ui.alert).toBe('No se pudo deshacer. Quedó en Falta apartar.');
  });

  it('mientras se deshace, Apartar queda ocupado y un segundo toque no escribe dos veces', async () => {
    let finish: (value: string) => void = () => {};
    book.undo = vi.fn(() => new Promise((resolve) => { finish = resolve as (value: string) => void; }));
    await mount();
    await send(editor('book'));
    const back = ui.answer!.fromEditor117.back;
    await act(async () => { back(accepted); back(accepted); });
    await settle();
    expect(ui.answer!.fromEditor117.leaving).toBe(true);
    finish('draft');
    await settle();
    expect(book.undo).toHaveBeenCalledTimes(1);
  });

  it('el formulario de Apartar vuelve si se aparta otra vez la misma opción, y no si cambia la opción', async () => {
    const { commit } = await mount();
    await send(editor('book'));
    const draftRef = ui.answer!.fromEditor117.bookDraft;
    draftRef.current = { base: accepted, proposal: 'propuesta-1', workshop: 'taller-ficticio', session: 'scope-1', form: { day: '2026-12-24' } };
    await act(async () => { ui.answer!.fromEditor117.back(accepted); });
    await settle();
    const again = { revision: 8, sent117: '{}' };
    book.accept = vi.fn(async () => ({ kind: 'booked', base: again }));
    await send(editor('book'));
    expect(ui.answer!.fromEditor117.bookDraft).toBe(draftRef);
    expect(draftRef.current).toEqual({ base: again, proposal: 'propuesta-1', workshop: 'taller-ficticio', session: 'scope-1', form: { day: '2026-12-24' } });
    await act(async () => { ui.answer!.fromEditor117.back(again); });
    await settle();
    commit.mockImplementation(async () => ({ ...saved, state: { ...saved.state, binding: scope('op-1') } }));
    await send(editor('book'));
    expect(draftRef.current).toBeNull();
  });

  it('una pestaña en Apartar deshace primero y va a donde se tocó con el aviso de guardado', async () => {
    const { onHandoff } = await mount();
    await send(editor('book'));
    await act(async () => { ui.frame!.onOpen('agenda'); });
    await settle();
    expect(book.undo).toHaveBeenCalledTimes(1);
    expect(onHandoff).toHaveBeenCalledTimes(1);
    expect(onHandoff.mock.calls[0]![0]).toEqual(expect.objectContaining({ input: { kind: 'navigation', target: 'agenda' }, notice117: SAVED }));
  });

  it('«Cotizar» en Apartar deshace y vuelve al inicio; si no puede, abre «Falta apartar»', async () => {
    await mount();
    await send(editor('book'));
    await act(async () => { ui.frame!.onOpen('home'); });
    await settle();
    expect(ui.answer).toBeNull();
    expect(ui.workspace?.initialEditor).toBeUndefined();
    expect(ui.alert).toBe(SAVED);

    book.undo = vi.fn(async () => 'accepted');
    await send(editor('book'));
    await act(async () => { ui.frame!.onOpen('home'); });
    await settle();
    expect(ui.list).toEqual(expect.objectContaining({ filter: 'Falta apartar' }));
    expect(ui.alert).toBe('No se pudo deshacer. Quedó en Falta apartar.');
  });

  it('si se anotó el envío y se quitó, reabre el borrador desde lo guardado antes de pedir que reintente', async () => {
    book.accept = vi.fn(async () => ({ kind: 'draft', wrote: true }));
    await mount();
    await send(editor('book'));
    expect(book.reopen).toHaveBeenCalledWith(port, ctx, 'propuesta-1');
    expect(ui.answer).toBeNull();
    expect(ui.workspace?.initialEditor).toBe(reopened.state);
    expect(ui.alert).toBe('No se pudo apartar. Vuelve a intentarlo.');
  });

  it('si la aceptación no entra y el envío tampoco se quita, abre «Por responder» y lo dice', async () => {
    book.accept = vi.fn(async () => ({ kind: 'waiting' }));
    await mount();
    await send(editor('book'));
    expect(ui.answer).toBeNull();
    expect(ui.workspace).toBeNull();
    expect(ui.list).toEqual(expect.objectContaining({ filter: 'Por responder' }));
    expect(ui.alert).toBe('No se pudo apartar. Quedó en Por responder.');
  });

  it('si al deshacer se quita la aceptación pero no el envío, «Volver» y las pestañas dicen que quedó en Por responder', async () => {
    book.undo = vi.fn(async () => 'waiting');
    await mount();
    await send(editor('book'));
    await act(async () => { ui.answer!.fromEditor117.back(accepted); });
    await settle();
    expect(ui.list).toEqual(expect.objectContaining({ filter: 'Por responder' }));
    expect(ui.alert).toBe('No se pudo deshacer. Quedó en Por responder.');

    const { onHandoff } = await mount();
    await send(editor('book'));
    await act(async () => { ui.frame!.onOpen('agenda'); });
    await settle();
    expect(onHandoff.mock.calls[0]![0].notice117).toBe('No se pudo deshacer. Quedó en Por responder.');
  });

  it('Apartar sigue a la vista hasta que el borrador se reabre: no asoma el inicio de Cotizar', async () => {
    let open: (value: unknown) => void = () => {};
    book.reopen = vi.fn(() => new Promise((resolve) => { open = resolve; }));
    await mount();
    await send(editor('book'));
    await act(async () => { ui.answer!.fromEditor117.back(accepted); });
    await settle();
    expect(ui.answer).not.toBeNull();
    expect(ui.answer!.fromEditor117.leaving).toBe(true);
    open(reopened);
    await settle();
    expect(ui.answer).toBeNull();
    expect(ui.workspace?.initialEditor).toBe(reopened.state);
  });

  it('la cuenta tocada en Apartar no deshace ni sale: avisa que aún no está y se queda', async () => {
    const { onHandoff } = await mount();
    await send(editor('book'));
    await act(async () => { ui.frame!.onOpen('account'); });
    await settle();
    expect(book.undo).not.toHaveBeenCalled();
    expect(onHandoff).not.toHaveBeenCalled();
    expect(ui.answer).not.toBeNull();
    expect(ui.alert).toBe('Esta función aún no está disponible.');
  });

  it('con pedido ya creado una pestaña en Apartar no deshace nada y dice que ya quedó apartado', async () => {
    book.undo = vi.fn(async () => 'booked');
    const { onHandoff } = await mount();
    await send(editor('book'));
    await act(async () => { ui.frame!.onOpen('clients'); });
    await settle();
    expect(onHandoff.mock.calls[0]![0].notice117).toBe('El pedido ya quedó apartado.');
  });
});

describe('QuoteDesk117 · salir del borrador guarda primero (#597)', () => {
  it('«Volver» guarda como «Guardar y salir» y vuelve a Cotizar si se empezó ahí', async () => {
    const { onHandoff, commit } = await mount();
    await send(editor('back'));
    expect(commit).toHaveBeenCalledTimes(1);
    expect(onHandoff).not.toHaveBeenCalled();
    expect(ui.workspace?.initialEditor).toBeUndefined();
    expect(ui.alert).toBe(SAVED);
  });

  it('«Volver» de un borrador abierto desde Mis cotizaciones regresa a la lista', async () => {
    await mount({ initialList: true });
    expect(ui.list).toEqual(expect.objectContaining({ back: true, waiting: false }));
    await act(async () => { ui.list!.onPick('propuesta-1'); });
    await settle();
    expect(ui.workspace?.initialEditor).toBe(reopened.state);
    await send(editor('back'));
    expect(ui.workspace).toBeNull();
    expect(ui.list).toEqual(expect.objectContaining({ back: true, waiting: false }));
    expect(ui.alert).toBe(SAVED);
  });

  it('«Volver» regresa a la pestaña de la lista que la florista eligió', async () => {
    await mount({ initialList: true });
    await act(async () => { ui.list!.onFilter('Borradores'); });
    await act(async () => { ui.list!.onPick('propuesta-1'); });
    await settle();
    await send(editor('back'));
    expect(ui.list).toEqual(expect.objectContaining({ back: true, filter: 'Borradores' }));
  });

  it('«Volver» de un borrador empezado desde la ficha de una clienta regresa a Clientes', async () => {
    const { onHandoff } = await mount({ presetClient: 'clienta-1' });
    await send(editor('back'));
    expect(onHandoff).toHaveBeenCalledTimes(1);
    expect(onHandoff.mock.calls[0]![0]).toEqual(expect.objectContaining({ input: { kind: 'navigation', target: 'clients' }, notice117: SAVED }));
  });

  it('la barra guarda y luego abre el destino con el aviso de guardado', async () => {
    for (const target of ['agenda', 'clients', 'more', 'alerts']) {
      const { onHandoff, commit } = await mount();
      await send(tab(target));
      expect(commit).toHaveBeenCalledTimes(1);
      expect(onHandoff).toHaveBeenCalledTimes(1);
      const forwarded = onHandoff.mock.calls[0]![0];
      expect(forwarded.input).toEqual({ kind: 'navigation', target });
      expect(forwarded.state.page).toBe('home');
      expect(forwarded.notice117).toBe(SAVED);
    }
  });

  it('«Cotizar» en la barra guarda y queda en el inicio de Cotizar', async () => {
    const { onHandoff, commit } = await mount();
    await send(tab('home'));
    expect(commit).toHaveBeenCalledTimes(1);
    expect(onHandoff).not.toHaveBeenCalled();
    expect(ui.workspace?.initialEditor).toBeUndefined();
    expect(ui.alert).toBe(SAVED);
  });

  it('si no se pudo guardar lo escrito, pregunta antes de salir y «Seguir editando» se queda', async () => {
    const { onHandoff } = await mount({ commit: null });
    await send(tab('agenda', written));
    expect(onHandoff).not.toHaveBeenCalled();
    expect(ui.workspace).not.toBeNull();
    expect(ui.leave).toEqual(expect.objectContaining({ fresh: true }));
    await act(async () => { ui.leave!.onStay(); });
    await settle();
    expect(ui.leave).toBeNull();
    expect(onHandoff).not.toHaveBeenCalled();
    expect(ui.workspace).not.toBeNull();
  });

  it('«Salir sin guardar» va a donde se tocó sin decir que guardó', async () => {
    const { onHandoff } = await mount({ commit: null });
    await send(tab('agenda', written));
    await act(async () => { ui.leave!.onLeave(); });
    await settle();
    expect(onHandoff).toHaveBeenCalledTimes(1);
    expect(onHandoff.mock.calls[0]![0].input).toEqual({ kind: 'navigation', target: 'agenda' });
    expect(onHandoff.mock.calls[0]![0].notice117).toBeUndefined();
  });

  it('un borrador nuevo sin nada escrito sale sin preguntar y sin aviso', async () => {
    const { onHandoff } = await mount({ commit: null });
    await send(tab('agenda'));
    expect(ui.leave).toBeNull();
    expect(onHandoff).toHaveBeenCalledTimes(1);
    expect(onHandoff.mock.calls[0]![0].input).toEqual({ kind: 'navigation', target: 'agenda' });
    expect(onHandoff.mock.calls[0]![0].notice117).toBeUndefined();
  });

  it('una foto, una descripción, un precio escrito, un ramo, una clienta o un encargo cuentan como escrito: pregunta', async () => {
    const touched: Props[] = [
      { ...editing, binding: scope('op-2', { ...blank, photoKey: '0123456789abcdef0123456789abcdef' }) },
      { ...editing, binding: scope('op-2', { ...blank, description: 'Rosas rojas' }) },
      { ...editing, binding: scope('op-2', { ...blank, intent: { kind: 'fixed', cents: 50000, source: 'typed' } }) },
      { ...editing, binding: scope('op-2', { ...blank, model: 'ramo-1' }) },
      { ...editing, binding: { ...scope('op-2'), typed: new Map([['precio', '500']]) } },
      { ...editing, clientId: 'clienta-1' },
      { ...editing, job: 'Aniversario' },
    ];
    for (const state of touched) {
      const { onHandoff } = await mount({ commit: null });
      await send(tab('agenda', state));
      expect(ui.leave).not.toBeNull();
      expect(onHandoff).not.toHaveBeenCalled();
    }
  });

  it('la ventana dice la causa probable solo si falta lo de una opción, y «se pierden los cambios» en un borrador ya guardado', async () => {
    await mount({ commit: null });
    await send(tab('agenda', { ...editing, job: 'Aniversario' }));
    expect(ui.leave).toEqual(expect.objectContaining({ fresh: true, incomplete: true }));
    await act(async () => { ui.leave!.onStay(); });
    await settle();
    await send(tab('agenda', written));
    expect(ui.leave).toEqual(expect.objectContaining({ fresh: true, incomplete: false }));

    await mount({ initialList: true, commit: null });
    await act(async () => { ui.list!.onPick('propuesta-1'); });
    await settle();
    await send(tab('agenda', written));
    expect(ui.leave).toEqual(expect.objectContaining({ fresh: false }));
  });

  it('«Guardar y salir» que no guarda sigue diciendo «Sin guardar»', async () => {
    await mount({ commit: null });
    await send(editor('save', undefined, written));
    expect(ui.leave).toBeNull();
    expect(ui.alert).toBe('Sin guardar');
  });

  it('con Deshacer pendiente no guarda ni sale', async () => {
    const { onHandoff, commit } = await mount();
    await send({ ...tab('agenda'), state: { ...editing, undo: 'line' } });
    expect(commit).not.toHaveBeenCalled();
    expect(onHandoff).not.toHaveBeenCalled();
    expect(ui.alert).toBe('Espera a que termine Deshacer.');
  });

  it('Cuenta delega en el shell sin guardar', async () => {
    const { onHandoff, commit } = await mount();
    await send(tab('account'));
    expect(commit).not.toHaveBeenCalled();
    expect(onHandoff).toHaveBeenCalledTimes(1);
    expect(onHandoff.mock.calls[0]![0].input).toEqual({ kind: 'navigation', target: 'account' });
    expect(onHandoff.mock.calls[0]![0].notice117).toBeUndefined();
    expect(ui.panel).toBeNull();
  });

  it('⋮ abre el menú local sin delegar ni guardar', async () => {
    const { onHandoff, commit } = await mount();
    await send(editor('menu'));
    expect(commit).not.toHaveBeenCalled();
    expect(onHandoff).not.toHaveBeenCalled();
    expect(ui.panel).toEqual(expect.objectContaining({
      testID: 'quote-menu-117',
      accessibilityLabel: 'Opciones de cotización',
    }));
  });
});

const DISCARD_ACTOR = 'uid-ficticio';
const DISCARD_NOW = '2026-12-19T10:00:00.000Z';
const DISCARD_QUOTE = 'propuesta-1';
const DISCARD_CTX = {
  key: 'ctx-1',
  data: { workshop: 'taller-ficticio', sessionKey: 'scope-1' },
} as unknown as Catalog117;

function discardDraftFields(): Fields {
  const scope = { workshop: 'taller-ficticio', proposal: DISCARD_QUOTE, session: 'scope-1', option: 'a', revision: 0 };
  const part: Part117 = {
    id: 'a', model: null, size: null,
    recipe: {
      scope,
      rows: [{
        id: 'fila-a',
        line: {
          type: 'material', measure: 'unidad', qty: '2', materialId: 'material-1', name: 'Rosa ficticia',
          kind: 'flor', recipeUnit: 'pieza', packagePriceCents: 200, unitsPerPackage: 1, applyFactor: true, seasonApplied: false,
        },
      }],
    },
    intent: { kind: 'fixed', cents: 900, source: 'typed', reason: 'precio ficticio' },
    status: 'ready', description: 'receta ficticia', photoKey: '0123456789abcdef0123456789abcdef',
  };
  const pair: Pair117 = {
    scope,
    parts: [part],
    budget: 70000,
    factors: [{ id: 'base', label: 'Base', multiplier: '2.6', isBase: true }],
  };
  const fields = pairedFields117(pair, scope, {
    createdBy: DISCARD_ACTOR, createdAt: DISCARD_NOW, entry: 'presupuesto', useSeasonPrices: false,
  }, { job: 'encargo ficticio', channel: 'WhatsApp', names: [{ option: 'a', name: 'Ramo ficticio' }] });
  if (fields === null) throw new Error('expected paired fields');
  return fields;
}

function discardAccount() {
  let seq = 1;
  let fail = false;
  const rows = new Map<string, RemoteRecord>();
  const ops: Operation[] = [];
  const transport: Transport = {
    async push(request) {
      if (fail) throw new NetworkError('sin red');
      const results = request.ops.map((op) => {
        ops.push(op);
        const key = `${op.entity}:${op.entityId}`;
        const current = rows.get(key);
        if (!current) return { opId: op.opId, status: 'invalid' as const, record: null, reason: 'unknown_record' };
        const fields: Fields = { ...current.fields };
        for (const [name, value] of Object.entries(op.fields)) {
          if (value === null) delete fields[name];
          else fields[name] = value;
        }
        const next: RemoteRecord = {
          ...current,
          revision: current.revision + 1,
          lastOpId: op.opId,
          updatedBy: 'D1',
          seq: ++seq,
          fields,
        };
        rows.set(key, next);
        return { opId: op.opId, status: 'applied' as const, record: next };
      });
      return { status: 200, body: { epoch: '', results } };
    },
    async pull() {
      return { status: 200, body: { epoch: '', records: [], nextCursor: 0, hasMore: false, folioHighWater: 0 } };
    },
  };
  return {
    rows, ops, transport,
    failNext(value: boolean) { fail = value; },
  };
}

async function discardWorld() {
  const store = new MemoryRecordStore();
  const account = discardAccount();
  let nextId = 0;
  const newId = () => `id-${++nextId}`;
  const engine = new SyncEngine(store, account.transport, { deviceId: 'device-1', deviceCode: 'D1' }, newId);
  const fields = discardDraftFields();
  const record: RemoteRecord = {
    entity: 'quote', id: DISCARD_QUOTE, revision: 1, lastOpId: 'seed', updatedBy: 'D1', seq: 1, deleted: false, fields,
  };
  await store.applyPullPage([record], {});
  account.rows.set(`quote:${DISCARD_QUOTE}`, record);
  return {
    store, engine, account, fields,
    deps: { store, engine, author: DISCARD_ACTOR, now: () => DISCARD_NOW, newId },
  };
}

function withWritersGate<T>(value: string | undefined, work: () => Promise<T>): Promise<T> {
  const previous = process.env.EXPO_PUBLIC_WORKSHOP_P7_WRITERS_ENABLED;
  if (value === undefined) delete process.env.EXPO_PUBLIC_WORKSHOP_P7_WRITERS_ENABLED;
  else process.env.EXPO_PUBLIC_WORKSHOP_P7_WRITERS_ENABLED = value;
  return work().finally(() => {
    if (previous === undefined) delete process.env.EXPO_PUBLIC_WORKSHOP_P7_WRITERS_ENABLED;
    else process.env.EXPO_PUBLIC_WORKSHOP_P7_WRITERS_ENABLED = previous;
  });
}

describe('QuoteDesk117 · descarte reversible P-132 (#635)', () => {
  it('sólo EXPO_PUBLIC_WORKSHOP_P7_WRITERS_ENABLED exactamente true enciende el descarte', async () => {
    for (const value of [undefined, '', 'false', 'TRUE', '1', 'true ']) {
      await withWritersGate(value, async () => {
        expect(quoteDeskDiscard117Enabled()).toBe(false);
        const world = await discardWorld();
        const result = await discardQuoteDeskDraft117(world.deps, DISCARD_CTX, {
          quoteId: DISCARD_QUOTE, expectedRevision: 1, discardId: 'descarte-1',
        });
        expect(result.status).toBe('rejected');
        expect(world.account.ops).toHaveLength(0);
      });
    }
    await withWritersGate('true', async () => expect(quoteDeskDiscard117Enabled()).toBe(true));
  });

  it('descarta y restituye con campos exactos, revisión exacta y sin predecesor, conservando receta y fotos', async () => {
    await withWritersGate('true', async () => {
      const world = await discardWorld();
      const discarded = await discardQuoteDeskDraft117(world.deps, DISCARD_CTX, {
        quoteId: DISCARD_QUOTE, expectedRevision: 1, discardId: 'descarte-1',
      });
      expect(discarded.status).toBe('acknowledged');
      expect(discarded.revision).toBe(2);
      expect(world.account.ops).toHaveLength(1);
      const op = world.account.ops[0]!;
      expect(op.entity).toBe('quote');
      expect(op.entityId).toBe(DISCARD_QUOTE);
      expect(op.kind).toBe('update');
      expect(Object.keys(op.fields)).toEqual(['discard117']);
      expect(op.baseRevision).toBe(1);
      expect(op.prevOpId == null).toBe(true);
      expect(op.discardId).toBe('descarte-1');
      const marked = op.fields.discard117;
      expect(typeof marked).toBe('string');
      expect(JSON.parse(String(marked))).toEqual({ version: 1, discardId: 'descarte-1', discardedAt: DISCARD_NOW });
      const stored = await world.store.getRecord('quote', DISCARD_QUOTE);
      expect(stored).not.toBeNull();
      expect(stored!.fields.draft117).toBe(world.fields.draft117);
      expect(stored!.fields.lines).toBe(world.fields.lines);
      expect(stored!.fields.imageKeys).toBe(world.fields.imageKeys);

      const restored = await restoreQuoteDeskDraft117(world.deps, DISCARD_CTX, {
        quoteId: DISCARD_QUOTE, discardId: 'descarte-1', expectedRevision: 2,
      });
      expect(restored.status).toBe('acknowledged');
      expect(world.account.ops).toHaveLength(2);
      const undo = world.account.ops[1]!;
      expect(Object.keys(undo.fields)).toEqual(['discard117']);
      expect(undo.fields.discard117).toBeNull();
      expect(undo.baseRevision).toBe(2);
      expect(undo.prevOpId == null).toBe(true);
      expect(undo.discardId).toBe('descarte-1');
      const after = await world.store.getRecord('quote', DISCARD_QUOTE);
      expect(after!.fields).toEqual(world.fields);
    });
  });

  it('queda pendiente sin éxito hasta el ACK de la misma cotización y el reintento no duplica la escritura', async () => {
    await withWritersGate('true', async () => {
      const world = await discardWorld();
      world.account.failNext(true);
      const pending = await discardQuoteDeskDraft117(world.deps, DISCARD_CTX, {
        quoteId: DISCARD_QUOTE, expectedRevision: 1, discardId: 'descarte-2',
      });
      expect(pending.status).toBe('pending');
      expect((await world.store.listPending())).toHaveLength(1);
      const info = await readQuoteDeskDiscard117(world.deps, DISCARD_CTX, DISCARD_QUOTE);
      expect(info.pending).toEqual(expect.objectContaining({ action: 'discard', discardId: 'descarte-2' }));
      expect(info.eligibleDiscard).toBe(false);

      world.account.failNext(false);
      const ack = await discardQuoteDeskDraft117(world.deps, DISCARD_CTX, {
        quoteId: DISCARD_QUOTE, expectedRevision: 1, discardId: 'descarte-2',
      });
      expect(ack.status).toBe('acknowledged');
      expect(world.account.ops).toHaveLength(1);
      expect(await world.store.listPending()).toHaveLength(0);
    });
  });

  it('no actúa sobre enviada, apartada o cobrada ni con revisión distinta', async () => {
    await withWritersGate('true', async () => {
      for (const variant of ['enviada', 'apartada', 'cobrada']) {
        const world = await discardWorld();
        const record = await world.store.getRecord('quote', DISCARD_QUOTE);
        if (variant === 'enviada') {
          await world.store.applyPullPage([{ ...record!, fields: { ...record!.fields, status: 'enviada' } }], {});
        } else if (variant === 'apartada') {
          await world.store.applyPullPage([{
            entity: 'order', id: 'pedido-1', revision: 1, lastOpId: 'o', updatedBy: 'D1', seq: 2, deleted: false,
            fields: { quoteId: DISCARD_QUOTE },
          }], {});
        } else {
          await world.store.applyPullPage([{ ...record!, fields: { ...record!.fields, counterSale117: '{}' } }], {});
        }
        const info = await readQuoteDeskDiscard117(world.deps, DISCARD_CTX, DISCARD_QUOTE);
        expect(info.eligibleDiscard).toBe(false);
        const result = await discardQuoteDeskDraft117(world.deps, DISCARD_CTX, {
          quoteId: DISCARD_QUOTE, expectedRevision: 1, discardId: 'descarte-3',
        });
        expect(result.status).toBe('rejected');
        expect(world.account.ops).toHaveLength(0);
      }
      const world = await discardWorld();
      const stale = await discardQuoteDeskDraft117(world.deps, DISCARD_CTX, {
        quoteId: DISCARD_QUOTE, expectedRevision: 99, discardId: 'descarte-4',
      });
      expect(stale.status).toBe('conflict');
      expect(world.account.ops).toHaveLength(0);
    });
  });

  it('menú, confirmación, pendiente, acuse enfocado y restitución con foco en la ficha', async () => {
    await withWritersGate('true', async () => {
      const discardPort = {
        read: vi.fn(async () => ({
          quoteId: DISCARD_QUOTE, revision: 5, eligible: true, eligibleDiscard: true, eligibleRestore: false,
          reason: null, marker: null, pending: null,
        })),
        discard: vi.fn()
          .mockResolvedValueOnce({
            status: 'pending', action: 'discard', quoteId: DISCARD_QUOTE, discardId: 'descarte-ui',
            opId: 'op-1', marker: null, revision: 5, fields: null, message: 'Pendiente de confirmar en tu cuenta.', reason: 'pendiente',
          })
          .mockResolvedValueOnce({
            status: 'acknowledged', action: 'discard', quoteId: DISCARD_QUOTE, discardId: 'descarte-ui',
            opId: 'op-1', marker: { version: 1, discardId: 'descarte-ui', discardedAt: DISCARD_NOW },
            revision: 6, fields: null, message: '', reason: null,
          }),
        restore: vi.fn()
          .mockResolvedValueOnce({
            status: 'pending', action: 'restore', quoteId: DISCARD_QUOTE, discardId: 'descarte-ui',
            opId: 'op-2', marker: null, revision: 6, fields: null, message: 'Pendiente de confirmar en tu cuenta.', reason: 'pendiente',
          })
          .mockResolvedValueOnce({
            status: 'acknowledged', action: 'restore', quoteId: DISCARD_QUOTE, discardId: 'descarte-ui',
            opId: 'op-2', marker: null, revision: 7, fields: null, message: '', reason: null,
          }),
      };
      await mount({ discardPort, nextId: () => 'descarte-ui' });
      await send(editor('menu'));
      expect(discardPort.read).toHaveBeenCalledWith(DISCARD_CTX, DISCARD_QUOTE);
      expect(ui.buttons['discard-draft-117-menu-entry']).toBeDefined();
      expect(ui.texts.some((text) => text.includes('Opciones de cotización'))).toBe(true);
      expect(ui.texts).toContain('Descartar borrador');

      await act(async () => { ui.buttons['discard-draft-117-menu-entry']!.onPress(); });
      await settle();
      expect(ui.seen.has('discard-draft-117-sheet')).toBe(true);
      expect(ui.texts).toContain('¿Descartar el borrador?');
      expect(ui.texts).toContain('Se quitará de Mis cotizaciones.');
      expect(ui.texts).toContain('Descartar');
      expect(ui.texts).toContain('Volver');

      await act(async () => { ui.buttons['discard-draft-117-back']!.onPress(); });
      await settle();
      expect(ui.seen.has('discard-draft-117-sheet')).toBe(false);
      expect(ui.panel).not.toBeNull();

      await act(async () => { ui.buttons['discard-draft-117-menu-entry']!.onPress(); });
      await settle();
      await act(async () => { ui.buttons['discard-draft-117-confirm']!.onPress(); });
      await settle();
      expect(discardPort.discard).toHaveBeenCalledWith(DISCARD_CTX, {
        quoteId: DISCARD_QUOTE, expectedRevision: 5, discardId: 'descarte-ui',
      });
      expect(ui.seen.has('discard-draft-117-sheet')).toBe(true);
      expect(ui.texts).toContain('Pendiente de confirmar en tu cuenta.');
      expect(ui.list).toBeNull();
      expect(ui.seen.has('discard-draft-117-notice')).toBe(false);

      const focusTargets: string[] = [];
      const focusSpy = vi.fn();
      const previousQuery = (globalThis.document as unknown as { querySelector?: unknown }).querySelector;
      (globalThis.document as unknown as { querySelector: (selector: string) => unknown }).querySelector = (selector: string) => {
        focusTargets.push(selector);
        return selector.includes('discard-draft-117-undo') ? { focus: focusSpy } : null;
      };
      try {
        await act(async () => { ui.buttons['discard-draft-117-confirm']!.onPress(); });
        await settle();
        expect(discardPort.discard).toHaveBeenCalledTimes(2);
        expect(discardPort.discard.mock.calls[1]![1]).toEqual({
          quoteId: DISCARD_QUOTE, expectedRevision: 5, discardId: 'descarte-ui', opId: 'op-1',
        });
        expect(ui.seen.has('discard-draft-117-sheet')).toBe(false);
        expect(ui.list).toEqual(expect.objectContaining({ back: false, waiting: false }));
        expect(ui.seen.has('discard-draft-117-notice')).toBe(true);
        expect(ui.texts).toContain('Borrador descartado');
        expect(ui.texts).toContain('Deshacer');
        expect(focusTargets.some((selector) => selector.includes('discard-draft-117-undo'))).toBe(true);
        expect(focusSpy).toHaveBeenCalled();

        await act(async () => { ui.buttons['discard-draft-117-undo']!.onPress(); });
        await settle();
        expect(discardPort.restore).toHaveBeenCalledWith(DISCARD_CTX, {
          quoteId: DISCARD_QUOTE, discardId: 'descarte-ui', expectedRevision: 6,
        });
        expect(ui.seen.has('discard-draft-117-notice')).toBe(true);
        expect(ui.texts).not.toContain('Cambio deshecho');
        expect(ui.list!.lastId).toBeNull();

        await act(async () => { ui.buttons['discard-draft-117-undo']!.onPress(); });
        await settle();
        expect(discardPort.restore).toHaveBeenCalledTimes(2);
        expect(discardPort.restore.mock.calls[1]![1]).toEqual({
          quoteId: DISCARD_QUOTE, discardId: 'descarte-ui', expectedRevision: 6, opId: 'op-2',
        });
        expect(ui.seen.has('discard-draft-117-notice')).toBe(false);
        expect(ui.list!.lastId).toBe(DISCARD_QUOTE);
        expect(ui.alert).toBe('Cambio deshecho');
      } finally {
        if (previousQuery === undefined) delete (globalThis.document as unknown as { querySelector?: unknown }).querySelector;
        else (globalThis.document as unknown as { querySelector?: unknown }).querySelector = previousQuery;
      }
    });
  });

  it('conserva confirmación, aviso y foco si la misma sesión se refresca durante el ACK de descarte', async () => {
    await withWritersGate('true', async () => {
      let release: (value: unknown) => void = () => {};
      const ack = new Promise((resolve) => { release = resolve; });
      const discardPort = {
        read: vi.fn(async () => ({
          quoteId: DISCARD_QUOTE, revision: 5, eligible: true, eligibleDiscard: true, eligibleRestore: false,
          reason: null, marker: null, pending: null,
        })),
        discard: vi.fn()
          .mockResolvedValueOnce({
            status: 'pending', action: 'discard', quoteId: DISCARD_QUOTE, discardId: 'descarte-refresh',
            opId: 'op-refresh', marker: null, revision: 5, fields: null,
            message: 'Pendiente de confirmar en tu cuenta.', reason: 'pendiente',
          })
          .mockImplementationOnce(() => ack),
        restore: vi.fn(),
      };
      const made = world({ discardPort, nextId: () => 'descarte-refresh' });
      let rerender: (next: Props) => void = () => {};
      function Host() {
        const [current, setCurrent] = useState<Props>(made.props);
        rerender = setCurrent;
        return createElement(QuoteDesk117, current as never);
      }
      await screen.mount(() => createElement(Host));
      await settle();
      await send(editor('menu'));
      await act(async () => { ui.buttons['discard-draft-117-menu-entry']!.onPress(); });
      await settle();
      await act(async () => { ui.buttons['discard-draft-117-confirm']!.onPress(); });
      await settle();
      await act(async () => { ui.buttons['discard-draft-117-confirm']!.onPress(); });
      expect(discardPort.discard).toHaveBeenCalledTimes(2);

      const nextCtx = { ...ctx, key: 'ctx-refresh', data: { ...ctx.data } };
      const nextPort = { ...port, deps: { ...port.deps } };
      await act(async () => { rerender({ ...made.props, ctx: nextCtx, port: nextPort }); });
      await settle();
      expect(ui.seen.has('discard-draft-117-sheet')).toBe(true);
      expect(discardPort.discard).toHaveBeenCalledTimes(2);

      await act(async () => {
        release({
          status: 'acknowledged', action: 'discard', quoteId: DISCARD_QUOTE, discardId: 'descarte-refresh',
          opId: 'op-refresh', marker: { version: 1, discardId: 'descarte-refresh', discardedAt: DISCARD_NOW },
          revision: 6, fields: null, message: '', reason: null,
        });
      });
      await settle();
      expect(ui.seen.has('discard-draft-117-sheet')).toBe(false);
      expect(ui.seen.has('discard-draft-117-notice')).toBe(true);
      expect(ui.texts).toContain('Borrador descartado');
      expect(ui.texts).toContain('Deshacer');
    });
  });

  it('al remontar recupera en lectura el opId exacto de un pendiente guardado con opId nulo', async () => {
    await withWritersGate('true', async () => {
      const engineWorld = await discardWorld();
      engineWorld.account.failNext(true);
      const prior = await discardQuoteDeskDraft117(engineWorld.deps, DISCARD_CTX, {
        quoteId: DISCARD_QUOTE, expectedRevision: 1, discardId: 'descarte-remontado',
      });
      expect(prior.status).toBe('pending');
      expect(prior.opId).not.toBeNull();

      let releaseFirst: (value: unknown) => void = () => {};
      const first = new Promise((resolve) => { releaseFirst = resolve; });
      const discardPort = {
        read: vi.fn(async () => ({
          quoteId: DISCARD_QUOTE, revision: 1, eligible: true, eligibleDiscard: true, eligibleRestore: false,
          reason: null, marker: null, pending: null,
        })),
        observe: vi.fn()
          .mockResolvedValueOnce({
            status: 'acknowledged', action: 'discard', quoteId: DISCARD_QUOTE, discardId: 'descarte-remontado',
            opId: prior.opId, marker: { version: 1, discardId: 'descarte-remontado', discardedAt: DISCARD_NOW },
            revision: 2, fields: null, message: '', reason: null,
          }),
        discard: vi.fn()
          .mockImplementationOnce(() => first),
        restore: vi.fn(),
      };
      const made = world({
        port: { ...port, deps: engineWorld.deps },
        discardPort,
        nextId: () => 'descarte-remontado',
      });
      let setVisible: (value: boolean) => void = () => {};
      function Host() {
        const [visible, setVisibleState] = useState(true);
        setVisible = setVisibleState;
        return visible ? createElement(QuoteDesk117, made.props as never) : null;
      }
      await screen.mount(() => createElement(Host));
      await settle();
      await send(editor('menu'));
      await act(async () => { ui.buttons['discard-draft-117-menu-entry']!.onPress(); });
      await settle();
      await act(async () => { ui.buttons['discard-draft-117-confirm']!.onPress(); });
      await settle();
      expect(discardPort.discard).toHaveBeenCalledTimes(1);
      expect(discardPort.discard.mock.calls[0]![1]).toEqual({
        quoteId: DISCARD_QUOTE, expectedRevision: 1, discardId: 'descarte-remontado',
      });

      await act(async () => { setVisible(false); });
      await settle();
      await act(async () => { setVisible(true); });
      await settle();
      expect(discardPort.discard).toHaveBeenCalledTimes(1);
      expect(discardPort.observe).toHaveBeenCalledTimes(1);
      expect(discardPort.observe.mock.calls[0]![1]).toEqual({
        action: 'discard', quoteId: DISCARD_QUOTE, expectedRevision: 1, discardId: 'descarte-remontado', opId: prior.opId,
      });

      await act(async () => {
        releaseFirst({
          status: 'acknowledged', action: 'discard', quoteId: DISCARD_QUOTE, discardId: 'descarte-remontado',
          opId: prior.opId, marker: { version: 1, discardId: 'descarte-remontado', discardedAt: DISCARD_NOW },
          revision: 2, fields: null, message: '', reason: null,
        });
      });
      await settle();
    });
  });

  it('sólo lee al desmontar durante la resolución y no encola si aún no hay recibo ni pendiente exacto', async () => {
    await withWritersGate('true', async () => {
      const engineWorld = await discardWorld();
      engineWorld.account.failNext(true);
      const prior = await discardQuoteDeskDraft117(engineWorld.deps, DISCARD_CTX, {
        quoteId: DISCARD_QUOTE, expectedRevision: 1, discardId: 'descarte-solo-lectura',
      });
      expect(prior.status).toBe('pending');
      expect(prior.opId).not.toBeNull();
      const priorEntries = await engineWorld.store.listPending();
      expect(priorEntries).toHaveLength(1);

      let releaseFirst: (value: unknown) => void = () => {};
      const first = new Promise((resolve) => { releaseFirst = resolve; });
      const firstPort = {
        read: vi.fn(async () => ({
          quoteId: DISCARD_QUOTE, revision: 1, eligible: true, eligibleDiscard: true, eligibleRestore: false,
          reason: null, marker: null, pending: null,
        })),
        observe: vi.fn(),
        discard: vi.fn(() => first),
        restore: vi.fn(),
      };
      const made = world({ discardPort: firstPort, nextId: () => 'descarte-solo-lectura' });

      let releasePrior: (value: unknown) => void = () => {};
      const priorGate = new Promise((resolve) => { releasePrior = resolve; });
      const readOnlyStore: typeof engineWorld.store = Object.assign(
        Object.create(Object.getPrototypeOf(engineWorld.store)) as typeof engineWorld.store,
        engineWorld.store,
        {
          listPending: () => priorGate,
          listFailed: async () => [],
          listConflicts: async () => [],
          getMeta: async () => null,
        },
      );
      const readOnlyPort = {
        read: vi.fn(),
        observe: vi.fn(async (_ctx: unknown, _input: unknown) => ({
          status: 'acknowledged', action: 'discard', quoteId: DISCARD_QUOTE, discardId: 'descarte-solo-lectura',
          opId: prior.opId, marker: { version: 1, discardId: 'descarte-solo-lectura', discardedAt: DISCARD_NOW },
          revision: 2, fields: null, message: '', reason: null,
        })),
        discard: vi.fn(),
        restore: vi.fn(),
      };
      const readOnlyProps = {
        ...made.props,
        port: { ...port, deps: { ...engineWorld.deps, store: readOnlyStore } },
        discardPort: readOnlyPort,
      };
      let rerender: (next: Props | null) => void = () => {};
      function Host() {
        const [current, setCurrent] = useState<Props | null>(made.props);
        rerender = setCurrent;
        return current === null ? null : createElement(QuoteDesk117, current as never);
      }
      await screen.mount(() => createElement(Host));
      await settle();
      await send(editor('menu'));
      await act(async () => { ui.buttons['discard-draft-117-menu-entry']!.onPress(); });
      await settle();
      await act(async () => { ui.buttons['discard-draft-117-confirm']!.onPress(); });
      await settle();
      expect(firstPort.discard).toHaveBeenCalledTimes(1);

      await act(async () => { rerender(null); });
      await settle();
      await act(async () => { rerender(readOnlyProps); });
      await settle();
      expect(readOnlyPort.observe).not.toHaveBeenCalled();
      expect(readOnlyPort.discard).not.toHaveBeenCalled();

      await act(async () => { rerender(null); });
      await settle();
      await act(async () => { releasePrior(priorEntries); });
      await settle();
      expect(readOnlyPort.observe).not.toHaveBeenCalled();
      expect(readOnlyPort.discard).not.toHaveBeenCalled();

      await act(async () => { rerender(readOnlyProps); });
      await settle();
      expect(readOnlyPort.observe).toHaveBeenCalledTimes(1);
      expect(readOnlyPort.observe.mock.calls[0]![1]).toEqual({
        action: 'discard', quoteId: DISCARD_QUOTE, expectedRevision: 1, discardId: 'descarte-solo-lectura', opId: prior.opId,
      });
      expect(readOnlyPort.discard).not.toHaveBeenCalled();

      await act(async () => {
        releaseFirst({
          status: 'pending', action: 'discard', quoteId: DISCARD_QUOTE, discardId: 'descarte-solo-lectura',
          opId: prior.opId, marker: null, revision: 1, fields: null,
          message: 'Pendiente de confirmar en tu cuenta.', reason: 'pendiente',
        });
      });
      await settle();
    });
  });

  it('un ACK tardío de descarte se reconoce por su opId exacto aunque salga del outbox y un fallo viejo de otro opId no contamina', async () => {
    await withWritersGate('true', async () => {
      const world = await discardWorld();
      world.account.failNext(true);
      const pending = await discardQuoteDeskDraft117(world.deps, DISCARD_CTX, {
        quoteId: DISCARD_QUOTE, expectedRevision: 1, discardId: 'descarte-tardio',
      });
      expect(pending.status).toBe('pending');
      expect(pending.opId).not.toBeNull();
      world.account.failNext(false);
      const report = await world.engine.sync();
      expect(report.state).toBe('synced');
      expect(await world.store.listPending()).toHaveLength(0);
      expect(world.account.ops).toHaveLength(1);

      const record = await world.store.getRecord('quote', DISCARD_QUOTE);
      expect(record).not.toBeNull();
      const oldOp: Operation = {
        opId: 'op-viejo', deviceId: 'device-1', entity: 'quote', entityId: DISCARD_QUOTE, kind: 'update',
        fields: { discard117: JSON.stringify({ version: 1, discardId: 'descarte-viejo', discardedAt: DISCARD_NOW }) },
        baseRevision: 1, discardId: 'descarte-viejo', protocolVersion: 6,
      };
      await world.store.saveLocalMutation(record!, oldOp);
      await world.store.applyPushResults({
        removeOpIds: [oldOp.opId], records: [], conflicts: [],
        failed: [{ localSeq: 1, op: oldOp, reason: 'bad_fields', record: null }],
        meta: {},
      });

      const retired = await discardQuoteDeskDraft117(world.deps, DISCARD_CTX, {
        quoteId: DISCARD_QUOTE, expectedRevision: 1, discardId: 'descarte-tardio',
      });
      expect(retired.status).toBe('acknowledged');
      expect(retired.opId).toBe(pending.opId);
      expect(world.account.ops).toHaveLength(1);
      const again = await discardQuoteDeskDraft117(world.deps, DISCARD_CTX, {
        quoteId: DISCARD_QUOTE, expectedRevision: 1, discardId: 'descarte-tardio', opId: pending.opId!,
      });
      expect(again.status).toBe('acknowledged');
      expect(world.account.ops).toHaveLength(1);
    });
  });

  it('un ACK tardío de recuperar se reconoce sin crear otra escritura aunque ya no esté en el outbox', async () => {
    await withWritersGate('true', async () => {
      const world = await discardWorld();
      const discarded = await discardQuoteDeskDraft117(world.deps, DISCARD_CTX, {
        quoteId: DISCARD_QUOTE, expectedRevision: 1, discardId: 'descarte-recuperar',
      });
      expect(discarded.status).toBe('acknowledged');
      world.account.failNext(true);
      const pending = await restoreQuoteDeskDraft117(world.deps, DISCARD_CTX, {
        quoteId: DISCARD_QUOTE, discardId: 'descarte-recuperar', expectedRevision: 2,
      });
      expect(pending.status).toBe('pending');
      expect(pending.opId).not.toBeNull();
      world.account.failNext(false);
      const report = await world.engine.sync();
      expect(report.state).toBe('synced');
      expect(await world.store.listPending()).toHaveLength(0);
      expect(world.account.ops).toHaveLength(2);

      const ack = await restoreQuoteDeskDraft117(world.deps, DISCARD_CTX, {
        quoteId: DISCARD_QUOTE, discardId: 'descarte-recuperar', expectedRevision: 2,
      });
      expect(ack.status).toBe('acknowledged');
      expect(ack.opId).toBe(pending.opId);
      expect(ack.revision).toBe(3);
      expect(world.account.ops).toHaveLength(2);
      const again = await restoreQuoteDeskDraft117(world.deps, DISCARD_CTX, {
        quoteId: DISCARD_QUOTE, discardId: 'descarte-recuperar', expectedRevision: 2, opId: pending.opId!,
      });
      expect(again.status).toBe('acknowledged');
      expect(world.account.ops).toHaveLength(2);
    });
  });

  it('el observador real del factory en restitución tampoco ejecuta run ni sync y reconoce el ACK exacto', async () => {
    await withWritersGate('true', async () => {
      const world = await discardWorld();
      const discarded = await discardQuoteDeskDraft117(world.deps, DISCARD_CTX, {
        quoteId: DISCARD_QUOTE, expectedRevision: 1, discardId: 'descarte-observar-restituir',
      });
      expect(discarded.status).toBe('acknowledged');
      world.account.failNext(true);
      const pending = await restoreQuoteDeskDraft117(world.deps, DISCARD_CTX, {
        quoteId: DISCARD_QUOTE, discardId: 'descarte-observar-restituir', expectedRevision: 2,
      });
      expect(pending.status).toBe('pending');
      expect(pending.opId).not.toBeNull();
      expect(world.account.ops).toHaveLength(1);

      let runCalls = 0;
      const run: QuoteDeskDiscard117Runner = async (work) => {
        runCalls += 1;
        return await work(world.deps, () => true);
      };
      const syncSpy = vi.spyOn(world.engine, 'sync');
      const port = createQuoteDeskDiscard117Port({
        deps: () => world.deps,
        live: () => true,
        run,
      });
      const observing = await port.observe(DISCARD_CTX, {
        action: 'restore', quoteId: DISCARD_QUOTE, discardId: 'descarte-observar-restituir',
        expectedRevision: 2, opId: pending.opId!,
      });
      expect(observing.status).toBe('pending');
      expect(runCalls).toBe(0);
      expect(syncSpy).not.toHaveBeenCalled();
      expect(world.account.ops).toHaveLength(1);
      expect(await world.store.listPending()).toHaveLength(1);

      world.account.failNext(false);
      const report = await world.engine.sync();
      expect(report.state).toBe('synced');
      expect(await world.store.listPending()).toHaveLength(0);
      expect(world.account.ops).toHaveLength(2);

      runCalls = 0;
      syncSpy.mockClear();
      const ack = await port.observe(DISCARD_CTX, {
        action: 'restore', quoteId: DISCARD_QUOTE, discardId: 'descarte-observar-restituir',
        expectedRevision: 2, opId: pending.opId!,
      });
      expect(ack.status).toBe('acknowledged');
      expect(runCalls).toBe(0);
      expect(syncSpy).not.toHaveBeenCalled();
      expect(world.account.ops).toHaveLength(2);
    });
  });

  it('el observador real del factory no ejecuta run ni sync ni crea otra op al recrear el port y luego reconoce el ACK', async () => {
    await withWritersGate('true', async () => {
      const engineWorld = await discardWorld();
      engineWorld.account.failNext(true);
      let runCalls = 0;
      const run: QuoteDeskDiscard117Runner = async (work) => {
        runCalls += 1;
        return await work(engineWorld.deps, () => true);
      };
      const syncSpy = vi.spyOn(engineWorld.engine, 'sync');
      const makePort = () => createQuoteDeskDiscard117Port({
        deps: () => engineWorld.deps,
        live: () => true,
        run,
      });
      const made = world({
        port: { ...port, deps: engineWorld.deps },
        discardPort: makePort(),
        nextId: () => 'descarte-factory',
      });
      let rerender: (next: Props) => void = () => {};
      function Host() {
        const [current, setCurrent] = useState<Props>(made.props);
        rerender = setCurrent;
        return createElement(QuoteDesk117, current as never);
      }
      await screen.mount(() => createElement(Host));
      await settle();
      await send(editor('menu'));
      await act(async () => { ui.buttons['discard-draft-117-menu-entry']!.onPress(); });
      await settle();
      await act(async () => { ui.buttons['discard-draft-117-confirm']!.onPress(); });
      await settle();
      expect(ui.texts).toContain('Pendiente de confirmar en tu cuenta.');
      expect(await engineWorld.store.listPending()).toHaveLength(1);
      expect(engineWorld.account.ops).toHaveLength(0);

      runCalls = 0;
      syncSpy.mockClear();
      await act(async () => {
        rerender({
          ...made.props,
          ctx: { ...ctx, key: 'ctx-refresh' },
          port: { ...port, deps: engineWorld.deps },
          discardPort: makePort(),
        });
      });
      await settle();
      expect(runCalls).toBe(0);
      expect(syncSpy).not.toHaveBeenCalled();
      expect(await engineWorld.store.listPending()).toHaveLength(1);
      expect(engineWorld.account.ops).toHaveLength(0);
      expect(ui.seen.has('discard-draft-117-sheet')).toBe(true);
      expect(ui.texts).toContain('Pendiente de confirmar en tu cuenta.');

      engineWorld.account.failNext(false);
      const report = await engineWorld.engine.sync();
      expect(report.state).toBe('synced');
      expect(await engineWorld.store.listPending()).toHaveLength(0);
      expect(engineWorld.account.ops).toHaveLength(1);

      runCalls = 0;
      syncSpy.mockClear();
      await act(async () => {
        rerender({
          ...made.props,
          ctx: { ...ctx, key: 'ctx-ack' },
          port: { ...port, deps: engineWorld.deps },
          discardPort: makePort(),
        });
      });
      await settle();
      expect(runCalls).toBe(0);
      expect(syncSpy).not.toHaveBeenCalled();
      expect(engineWorld.account.ops).toHaveLength(1);
      expect(ui.seen.has('discard-draft-117-sheet')).toBe(false);
      expect(ui.seen.has('discard-draft-117-notice')).toBe(true);
      expect(ui.texts).toContain('Borrador descartado');
    });
  });
});

describe('QuoteDesk117 · Guardar como ramo nuevo desde ⋮ (#647)', () => {
  it('con permiso de catálogo ofrece la entrada y envía newModel al workspace', async () => {
    await mount({ canSaveModel117: true });
    await send(editor('menu'));
    const entry = ui.buttons['quote-menu-save-model-117'];
    expect(entry).toBeDefined();
    expect(entry!.accessibilityLabel).toBe('Guardar como ramo nuevo');
    await act(async () => { entry!.onPress(); });
    await settle();
    expect(ui.workspace!.command).toEqual({ id: expect.any(Number), kind: 'newModel' });
    const id = ui.workspace!.command!.id as number;
    await act(async () => { ui.workspace!.onCommandDone!(id); });
    await settle();
    expect(ui.workspace!.command).toBeNull();
  });

  it('sin permiso de catálogo no muestra la entrada en el menú', async () => {
    await mount({ canSaveModel117: false });
    await send(editor('menu'));
    expect(ui.buttons['quote-menu-save-model-117']).toBeUndefined();
  });
});

describe('QuoteDesk117 · intents declarativos de gestos (#657 Major 2)', () => {
  it('Compartir en borrador pide preview del destino exacto y abre la revisión de esa cotización', async () => {
    await mount({ initialList: true });
    await act(async () => { ui.list!.onGestureIntent118('propuesta-1', 'share'); });
    await settle();
    expect(ui.workspace).not.toBeNull();
    expect(ui.workspace!.command).toEqual({ id: expect.any(Number), kind: 'preview' });
    await send(editor('preview'));
    expect(ui.review!.proposal).toBe('propuesta-1');
    expect(ui.review!.copyIntent118 ?? null).toBeNull();
  });

  it('Copiar mensaje conserva el token scoped y lo limpia al terminar; no lo entrega a otra cotización', async () => {
    await mount({ initialList: true });
    await act(async () => { ui.list!.onGestureIntent118('propuesta-1', 'copyMessage'); });
    await settle();
    expect(ui.workspace!.command).toMatchObject({ kind: 'preview' });
    await send(editor('preview'));
    expect(ui.review!.proposal).toBe('propuesta-1');
    const token = ui.review!.copyIntent118?.token as number;
    expect(typeof token).toBe('number');
    // Una revisión de otra cotización no recibe ese intent.
    await act(async () => {
      ui.review!.onCopyIntentDone118?.(token);
    });
    await settle();
    expect(ui.review!.copyIntent118 ?? null).toBeNull();
  });

  it('Guardar como ramo nuevo pide newModel solo con permiso de catálogo', async () => {
    const allowed = await mount({ initialList: true, canSaveModel117: true });
    await act(async () => { ui.list!.onGestureIntent118('propuesta-1', 'saveModel'); });
    await settle();
    expect(allowed.commit).not.toHaveBeenCalled();
    expect(ui.workspace!.command).toMatchObject({ kind: 'newModel' });

    await screen.unmount();
    ui.clear();
    book.reopen = vi.fn(async () => reopened);
    const denied = await mount({ initialList: true, canSaveModel117: false });
    const reopenCalls = (book.reopen as unknown as ReturnType<typeof vi.fn>).mock.calls.length;
    await act(async () => { ui.list!.onGestureIntent118('propuesta-1', 'saveModel'); });
    await settle();
    expect((book.reopen as unknown as ReturnType<typeof vi.fn>).mock.calls.length).toBe(reopenCalls);
    expect(denied.commit).not.toHaveBeenCalled();
    expect(ui.workspace).toBeNull();
  });

  it('bloqueo de app cancela el intent pendiente antes de que responda la lectura', async () => {
    let release: ((value: Props) => void) | null = null;
    book.reopen = vi.fn(() => new Promise<Props>((resolve) => { release = resolve; }));
    const made = world({ initialList: true });
    await screen.mount(() => createElement(QuoteDesk117, made.props as never));
    await settle();
    await act(async () => { ui.list!.onGestureIntent118('propuesta-1', 'share'); });
    made.props.locked = true;
    await screen.redraw();
    await act(async () => { release?.(reopened); });
    await settle();
    expect(ui.workspace).toBeNull();
    expect(ui.review).toBeNull();
  });

  it('cambio de cuenta/taller cancela el intent pendiente y no lo aplica a la fila anterior', async () => {
    let release: ((value: Props) => void) | null = null;
    book.reopen = vi.fn(() => new Promise<Props>((resolve) => { release = resolve; }));
    const made = world({ initialList: true });
    await screen.mount(() => createElement(QuoteDesk117, made.props as never));
    await settle();
    await act(async () => { ui.list!.onGestureIntent118('propuesta-1', 'copyMessage'); });
    made.props.ctx = { key: 'ctx-2', data: { workshop: 'otro-taller', sessionKey: 'scope-2' } };
    await screen.redraw();
    await act(async () => { release?.(reopened); });
    await settle();
    expect(ui.workspace).toBeNull();
    expect(ui.review).toBeNull();
  });

  it('al pedir otra fila mientras la primera no responde se cancela la primera y nunca abre su preview', async () => {
    let release: ((value: Props) => void) | null = null;
    book.reopen = vi.fn(() => new Promise<Props>((resolve) => { release = resolve; }));
    await mount({ initialList: true });
    await act(async () => { ui.list!.onGestureIntent118('propuesta-1', 'share'); });
    await act(async () => { ui.list!.onGestureIntent118('propuesta-2', 'share'); });
    await act(async () => { release?.(reopened); });
    await settle();
    expect(ui.workspace).toBeNull();
    expect(ui.review).toBeNull();
    expect(ui.list).not.toBeNull();
  });

  it('al desmontar con la lectura pendiente no abre ni ejecuta nada después', async () => {
    let release: ((value: Props) => void) | null = null;
    book.reopen = vi.fn(() => new Promise<Props>((resolve) => { release = resolve; }));
    await mount({ initialList: true });
    await act(async () => { ui.list!.onGestureIntent118('propuesta-1', 'copyMessage'); });
    await screen.unmount();
    await act(async () => { release?.(reopened); });
    await settle();
    expect(ui.workspace).toBeNull();
    expect(ui.review).toBeNull();
  });
});
