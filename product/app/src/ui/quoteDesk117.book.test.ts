// #597 (P-122 A-R2 + S1-R2) · El escritorio de cotizar recibe «Apartar pedido», «Volver» y la barra desde el borrador
// sin el aviso falso «Esta función aún no está disponible.». Datos ficticios; los componentes de pantalla son dobles.
import { createRequire } from 'node:module';
import { act, createElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeScreen } from './mountedDom';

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
  clear() {
    this.workspace = null;
    this.list = null;
    this.answer = null;
    this.review = null;
    this.frame = null;
    this.leave = null;
    this.panel = null;
    this.alert = null;
  },
}));
const book = vi.hoisted(() => ({
  accept: null as null | ((...args: unknown[]) => Promise<unknown>),
  undo: null as null | ((...args: unknown[]) => Promise<unknown>),
  reopen: null as null | ((...args: unknown[]) => Promise<unknown>),
}));

vi.mock('react-native', () => ({
  Platform: { OS: 'web' },
  StyleSheet: { create: (styles: Props) => styles },
  Text: () => null,
  Pressable: ({ children }: Props) => (typeof children === 'function' ? children({ pressed: false }) : children ?? null),
  View: ({ children, accessibilityRole, accessibilityLabel, testID }: Props) => {
    if (accessibilityRole === 'alert') ui.alert = accessibilityLabel;
    if (testID === 'quote-menu-117' || accessibilityLabel === 'Opciones de cotización') {
      ui.panel = { testID, accessibilityLabel };
    }
    return children ?? null;
  },
}));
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

import { QuoteDesk117 } from './QuoteDesk117';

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

type World = { canOrders?: boolean; commit?: unknown; canBook117?: boolean; initialList?: boolean; presetClient?: string };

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
    ctx, port, commit, reviewFactory: factory, onHandoff, locked: false, night: false, reducedMotion: false, textScale: 1,
    accountName: null, alerts: 0, late: 0,
    ...(patch.canBook117 !== undefined ? { canBook117: patch.canBook117 } : {}),
    ...(patch.initialList ? { initialList: true } : {}),
    ...(patch.presetClient !== undefined ? { presetClient: patch.presetClient } : {}),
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
