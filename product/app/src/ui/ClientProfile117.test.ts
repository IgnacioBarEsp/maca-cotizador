import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ClientInput117, ClientProfileIntent118, ClientsProps117, PortraitUndo117 } from '../quote/clientTypes117';
import type { ClientRecord } from '../quote/repository';
import { allByTag, allButtons, byTestId, byText, click, propsOf, settle, webScreen } from '../test/webDom';
import { ClientProfile117 } from './ClientProfile117.web';
import { AppLocked117 } from './appLock117';

const contact = vi.hoisted(() => ({ openClientContact: vi.fn() }));
vi.mock('../platform/clientContact', () => ({ openClientContact: contact.openClientContact }));

const screen = webScreen();

type ExtraRecord = ClientRecord & { portrait117?: string | null; instagramHandle117?: string | null };

function client(overrides: Partial<ExtraRecord> = {}): ClientRecord {
  return {
    id: 'c1',
    name: 'Clienta Ficticia',
    phone: '+525550000142',
    channel: 'whatsapp',
    notes: null,
    createdAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  };
}

async function show(current: ClientRecord, extra: { photoUndo?: PortraitUndo117; onPhotoUndone?: () => void; save?: ClientsProps117['people']['save']; focusHeading?: boolean; onHeadingFocused?: () => void; profileIntent?: ClientProfileIntent118 | null; onProfileIntentHandled?: (token: number) => void; currentLive?: () => boolean; start?: ClientsProps117['start']; locked?: boolean; orders?: ClientsProps117['people']['orders']; quotes?: ClientsProps117['people']['quotes']; openRecord?: ClientsProps117['openRecord'] } = {}) {
  const props: ClientsProps117 = {
    people: {
      clients: [current],
      orders: extra.orders ?? [],
      quotes: extra.quotes ?? [],
      models: [],
      current: extra.currentLive ?? (() => true),
      paired: async () => [],
      save: extra.save ?? (vi.fn() as unknown as ClientsProps117['people']['save']),
    },
    cancel() {},
    ...(extra.start ? { start: extra.start } : {}),
    ...(extra.openRecord ? { openRecord: extra.openRecord } : {}),
  };
  await screen.mount(() => createElement(AppLocked117.Provider, { value: extra.locked ?? false },
    createElement(ClientProfile117, {
      client: current, props, back() {}, edit() {},
      ...(extra.photoUndo ? { photoUndo: extra.photoUndo } : {}),
      ...(extra.onPhotoUndone ? { onPhotoUndone: extra.onPhotoUndone } : {}),
      ...(extra.focusHeading ? { focusHeading: true } : {}),
      ...(extra.onHeadingFocused ? { onHeadingFocused: extra.onHeadingFocused } : {}),
      ...(extra.profileIntent !== undefined ? { profileIntent: extra.profileIntent } : {}),
      ...(extra.onProfileIntentHandled ? { onProfileIntentHandled: extra.onProfileIntentHandled } : {}),
    })));
  await settle();
}

const jpeg = (bytes = 120): string => `data:image/jpeg;base64,${'A'.repeat(Math.ceil(bytes / 3) * 4)}`;
const imgSrc = (root: ReturnType<typeof byTestId>): string | null => {
  const img = root?.querySelector('img') as { getAttribute?: (name: string) => string | null; src?: string } | null | undefined;
  return img?.getAttribute?.('src') ?? img?.src ?? null;
};

async function openContact(): Promise<ReturnType<typeof byTestId>> {
  const trigger = byTestId(screen.container, 'client-contact');
  if (!trigger) throw new Error('No está «Contactar».');
  await click(trigger);
  return trigger;
}

const dialog = () => allByTag(screen.container, 'dialog')[0]!;
const action = (label: string) => byText(screen.container, label, 'button')!;

describe('ClientProfile117 · Contactar', () => {
  beforeEach(() => {
    contact.openClientContact.mockReset();
    contact.openClientContact.mockResolvedValue(undefined);
  });

  it('conserva clases, etiquetas y orden; sin dato apaga los canales e Instagram queda inactivo', async () => {
    await show(client({ phone: null }));
    const trigger = await openContact();
    const buttons = allButtons(dialog());
    expect(buttons.map((button) => button.textContent?.trim())).toEqual(['WhatsApp', 'Instagram', 'Llamada', 'Cerrar']);
    expect(buttons.map((button) => propsOf(button)?.className)).toEqual(['btn light', 'btn light', 'btn light', 'btn light']);
    for (const label of ['WhatsApp', 'Instagram', 'Llamada']) expect(propsOf(action(label))?.disabled, label).toBe(true);
    await click(action('WhatsApp'));
    await click(action('Llamada'));
    expect(contact.openClientContact).not.toHaveBeenCalled();
    expect(screen.container.textContent).not.toMatch(/Prueba de contacto|Simulación|simulada/);
    await click(action('Cerrar'));
    expect(dialog().open).toBe(false);
    expect(screen.document.activeElement).toBe(trigger);
  });

  it('llama con el teléfono canónico y no abre WhatsApp si el canal no está declarado', async () => {
    await show(client({ phone: '55 0000 0142', channel: 'telefono' }));
    const trigger = await openContact();
    expect(propsOf(action('Llamada'))?.disabled).toBe(false);
    expect(propsOf(action('WhatsApp'))?.disabled).toBe(true);
    expect(propsOf(action('Instagram'))?.disabled).toBe(true);
    await click(action('WhatsApp'));
    expect(contact.openClientContact).not.toHaveBeenCalled();
    await click(action('Llamada'));
    await settle();
    expect(contact.openClientContact).toHaveBeenCalledTimes(1);
    expect(contact.openClientContact).toHaveBeenCalledWith('call', '+525500000142');
    expect(dialog().open).toBe(false);
    expect(screen.document.activeElement).toBe(trigger);
  });

  it('WhatsApp solo abre con canal declarado; un rechazo del doble cierra y devuelve el foco a Contactar', async () => {
    let reject: (reason?: unknown) => void = () => undefined;
    contact.openClientContact.mockImplementationOnce(() => new Promise((_, fail) => { reject = fail; }));
    await show(client({ channel: 'whatsapp' }));
    const trigger = await openContact();
    expect(propsOf(action('WhatsApp'))?.disabled).toBe(false);
    expect(propsOf(action('Llamada'))?.disabled).toBe(false);
    expect(propsOf(action('Instagram'))?.disabled).toBe(true);
    await click(action('WhatsApp'));
    expect(contact.openClientContact).toHaveBeenCalledTimes(1);
    expect(contact.openClientContact).toHaveBeenCalledWith('write', '+525550000142');
    expect(dialog().open).toBe(false);
    screen.document.activeElement = null;
    reject(new Error('sin app'));
    await settle();
    expect(screen.document.activeElement).toBe(trigger);
  });

  it('un teléfono E.164 incompleto no abre ningún enlace', async () => {
    await show(client({ phone: '+5255000001', channel: 'whatsapp' }));
    const trigger = await openContact();
    expect(propsOf(action('WhatsApp'))?.disabled).toBe(true);
    expect(propsOf(action('Llamada'))?.disabled).toBe(true);
    await click(action('WhatsApp'));
    await click(action('Llamada'));
    expect(contact.openClientContact).not.toHaveBeenCalled();
    await click(action('Cerrar'));
    expect(screen.document.activeElement).toBe(trigger);
  });
});

describe('ClientProfile117 · P-131 retrato e Instagram', () => {
  afterEach(() => { vi.unstubAllEnvs(); });
  beforeEach(() => {
    contact.openClientContact.mockReset();
    contact.openClientContact.mockResolvedValue(undefined);
  });

  it('con el indicador literal true muestra la foto y abre Instagram confirmado solo al elegir la acción', async () => {
    vi.stubEnv('EXPO_PUBLIC_WORKSHOP_P7_WRITERS_ENABLED', 'true');
    const avatar = jpeg();
    const handle = 'clienta.ficticia';
    await show(client({ channel: 'instagram', portrait117: avatar, instagramHandle117: handle }));
    expect(imgSrc(byTestId(screen.container, 'client-portrait'))).toBe(avatar);
    const trigger = await openContact();
    expect(contact.openClientContact).not.toHaveBeenCalled();
    expect(propsOf(action('Instagram'))?.disabled).toBe(false);
    await click(action('Instagram'));
    await settle();
    expect(contact.openClientContact).toHaveBeenCalledTimes(1);
    expect(contact.openClientContact).toHaveBeenCalledWith('instagram', handle);
    expect(dialog().open).toBe(false);
    expect(screen.document.activeElement).toBe(trigger);
  });

  it('con el indicador apagado oculta el retrato y deja Instagram inactivo aunque haya handle', async () => {
    await show(client({ channel: 'instagram', portrait117: jpeg(), instagramHandle117: 'clienta.ficticia' }));
    expect(byTestId(screen.container, 'client-portrait')).toBeNull();
    const trigger = await openContact();
    expect(propsOf(action('Instagram'))?.disabled).toBe(true);
    await click(action('Instagram'));
    expect(contact.openClientContact).not.toHaveBeenCalled();
    await click(action('Cerrar'));
    expect(screen.document.activeElement).toBe(trigger);
  });

  it('un handle no canónico no genera enlace de Instagram', async () => {
    vi.stubEnv('EXPO_PUBLIC_WORKSHOP_P7_WRITERS_ENABLED', 'true');
    await show(client({ channel: 'instagram', instagramHandle117: 'no vale!!' }));
    await openContact();
    expect(propsOf(action('Instagram'))?.disabled).toBe(true);
    await click(action('Instagram'));
    expect(contact.openClientContact).not.toHaveBeenCalled();
  });

  it('la retirada guardada enfoca Deshacer y vuelve con la revisión posterior', async () => {
    vi.stubEnv('EXPO_PUBLIC_WORKSHOP_P7_WRITERS_ENABLED', 'true');
    const avatar = jpeg();
    const base: ClientInput117 = {
      name: 'Clienta Ficticia', phone: '+525550000142', channel: 'instagram', notes: '',
      portrait117: null, instagramHandle117: 'clienta.ficticia',
    };
    const save = vi.fn().mockResolvedValue({ status: 'saved', id: 'c1' });
    const onPhotoUndone = vi.fn();
    await show(client({ channel: 'instagram', portrait117: null, instagramHandle117: 'clienta.ficticia' }), {
      photoUndo: { photo: avatar, base }, onPhotoUndone, save: save as unknown as ClientsProps117['people']['save'],
    });
    const undo = byTestId(screen.container, 'client-photo-undo');
    expect(undo).not.toBeNull();
    expect(byTestId(screen.container, 'client-photo-undo-notice')?.textContent).toContain('Foto retirada.');
    expect(screen.document.activeElement).toBe(undo);
    await click(undo!);
    await settle();
    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith('c1', { ...base, portrait117: avatar }, base);
    expect(onPhotoUndone).toHaveBeenCalledTimes(1);
    const restored = byTestId(screen.container, 'client-photo-restored');
    expect(restored?.textContent).toBe('Foto recuperada.');
    expect(propsOf(restored!)?.tabIndex).toBe(-1);
    expect(screen.document.activeElement).toBe(restored);
  });

  it('tras guardar enfoca el encabezado de la ficha una vez y respeta el foco prioritario de Deshacer', async () => {
    vi.stubEnv('EXPO_PUBLIC_WORKSHOP_P7_WRITERS_ENABLED', 'true');
    const onHeadingFocused = vi.fn();
    await show(client(), { focusHeading: true, onHeadingFocused });
    const heading = byText(screen.container, 'Clienta Ficticia', 'h1');
    expect(heading).not.toBeNull();
    expect(propsOf(heading!)?.tabIndex).toBe(-1);
    expect(screen.document.activeElement).toBe(heading);
    expect(onHeadingFocused).toHaveBeenCalledTimes(1);

    const avatar = jpeg();
    const base: ClientInput117 = {
      name: 'Clienta Ficticia', phone: '+525550000142', channel: 'whatsapp', notes: '',
      portrait117: null, instagramHandle117: null,
    };
    await show(client({ portrait117: null }), { focusHeading: true, photoUndo: { photo: avatar, base } });
    expect(screen.document.activeElement).toBe(byTestId(screen.container, 'client-photo-undo'));
  });

  it('si la retirada chocó con otro teléfono no pisa el cambio remoto', async () => {
    vi.stubEnv('EXPO_PUBLIC_WORKSHOP_P7_WRITERS_ENABLED', 'true');
    const avatar = jpeg();
    const base: ClientInput117 = {
      name: 'Clienta Ficticia', phone: '+525550000142', channel: 'whatsapp', notes: '',
      portrait117: null, instagramHandle117: null,
    };
    const save = vi.fn().mockResolvedValue({ status: 'conflict', field: 'portrait117', client: client() });
    const onPhotoUndone = vi.fn();
    await show(client({ portrait117: null }), {
      photoUndo: { photo: avatar, base }, onPhotoUndone, save: save as unknown as ClientsProps117['people']['save'],
    });
    await click(byTestId(screen.container, 'client-photo-undo')!);
    await settle();
    expect(onPhotoUndone).toHaveBeenCalledTimes(1);
    expect(byTestId(screen.container, 'client-photo-restored')).toBeNull();
    const error = byTestId(screen.container, 'client-photo-undo-error');
    expect(error?.textContent).toContain('cambió');
    expect(propsOf(error!)?.tabIndex).toBe(-1);
    expect(screen.document.activeElement).toBe(error);
  });
});

describe('ClientProfile117 · intents declarativos de la lista (#657)', () => {
  const openDialogs = () => allByTag(screen.container, 'dialog').filter((node) => node.open === true);

  it('abre Contactar por intent exacto y avisa consumido; otro cliente no recibe el intent', async () => {
    const handled = vi.fn();
    await show(client(), {
      profileIntent: { token: 3, clientId: 'c1', kind: 'contact' },
      onProfileIntentHandled: handled,
    });
    expect(handled).toHaveBeenCalledWith(3);
    expect(openDialogs()).toHaveLength(1);
    expect(byTestId(screen.container, 'client-contact')).toBeTruthy();

    handled.mockReset();
    await show(client(), {
      profileIntent: { token: 4, clientId: 'otro', kind: 'contact' },
      onProfileIntentHandled: handled,
    });
    expect(handled).not.toHaveBeenCalled();
    expect(openDialogs()).toHaveLength(0);
  });

  it('abre Cotizar por intent, cierra con foco de vuelta en el botón de origen', async () => {
    const handled = vi.fn();
    const start = vi.fn();
    await show(client(), {
      start,
      profileIntent: { token: 5, clientId: 'c1', kind: 'start' },
      onProfileIntentHandled: handled,
    });
    expect(handled).toHaveBeenCalledWith(5);
    const dialogs = openDialogs();
    expect(dialogs).toHaveLength(1);
    const close = byText(dialogs[0]!, 'Cerrar', 'button')!;
    await click(close);
    expect(openDialogs()).toHaveLength(0);
    expect(screen.document.activeElement).toBe(byTestId(screen.container, 'client-start'));
    expect(start).not.toHaveBeenCalled();
  });

  it('cancela el intent con AppLock o sesión no vigente sin abrir ninguna hoja', async () => {
    const handled = vi.fn();
    await show(client(), {
      locked: true,
      profileIntent: { token: 6, clientId: 'c1', kind: 'contact' },
      onProfileIntentHandled: handled,
    });
    expect(handled).toHaveBeenCalledWith(6);
    expect(openDialogs()).toHaveLength(0);

    handled.mockReset();
    await show(client(), {
      currentLive: () => false,
      profileIntent: { token: 7, clientId: 'c1', kind: 'start' },
      start: vi.fn(),
      onProfileIntentHandled: handled,
    });
    expect(handled).toHaveBeenCalledWith(7);
    expect(openDialogs()).toHaveLength(0);
  });
});

describe('ClientProfile117 · filas de pedido y cotización (#657)', () => {
  const order = {
    id: 'o1', quoteId: 'q1', clientId: 'c1', modelId: null, origin: 'propio',
    description: 'Ramo pedido ficticio', folio: 'D1-0001', folioReview: false,
    itemsCents: 120000, shippingCents: 0, totalCents: 120000, state: 'confirmado', stateHistory: [],
    modality: 'recoleccion', deliveryDate: '2026-12-20', shiftId: null, deliveryTime: null,
    createdAt: '2026-12-19T10:00:00Z', createdBy: 'f', pending: false, practice: false,
    lines: [], fields: { booking117: '{}' },
  } as unknown as ClientsProps117['people']['orders'][number];
  const quote = {
    id: 'q1', clientId: 'c1', title: 'Ramo cotizado ficticio', status: 'enviada',
    createdAt: '2026-12-19T09:00:00Z', finalPriceCents: 120000, validUntil: null,
  } as unknown as ClientsProps117['people']['quotes'][number];

  it('usa el puerto único para abrir pedido y cotización desde botones visibles', async () => {
    const openRecord = vi.fn();
    await show(client(), { orders: [order], quotes: [quote], openRecord });
    const orderRow = byTestId(screen.container, 'client-order-row')!;
    const quoteRow = byTestId(screen.container, 'client-quote-row')!;
    expect(orderRow.tagName).toBe('BUTTON');
    expect(quoteRow.tagName).toBe('BUTTON');
    expect(quoteRow.getAttribute('data-quote-id')).toBe('q1');
    await click(orderRow);
    expect(openRecord).toHaveBeenLastCalledWith({ kind: 'order', id: 'o1' });
    await click(quoteRow);
    expect(openRecord).toHaveBeenLastCalledWith({ kind: 'quote', id: 'q1', clientId: 'c1' });
  });

  it('sin puerto deja la fila de cotización estática y conserva el respaldo de pedido', async () => {
    const orderSpy = vi.fn();
    const props: ClientsProps117 = {
      people: {
        clients: [client()],
        orders: [order],
        quotes: [quote],
        models: [],
        current: () => true,
        paired: async () => [],
        save: vi.fn() as unknown as ClientsProps117['people']['save'],
      },
      cancel() {},
      order: orderSpy,
    };
    await screen.mount(() => createElement(ClientProfile117, {
      client: client(), props, back() {}, edit() {},
    }));
    await settle();
    const orderRow = byTestId(screen.container, 'client-order-row')!;
    expect(orderRow.tagName).toBe('BUTTON');
    await click(orderRow);
    expect(orderSpy).toHaveBeenCalledWith('o1');
    expect(byTestId(screen.container, 'client-quote-row')?.tagName).toBe('DIV');
  });
});
