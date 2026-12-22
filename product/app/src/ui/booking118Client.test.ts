import { act, createElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeScreen } from './mountedDom';
import type { ReviewProps117 } from './reviewProps117';
import type { Catalog117 } from '../quote/openEditor117';
import { useBooking117 } from './useBooking117';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { UnlinkedTransport } from '../sync/http-transport';
import { loadQuotes } from '../quote/repository';

const mocked = vi.hoisted(() => ({ read: vi.fn() }));
vi.mock('../order/book117', () => ({
  readBook117: mocked.read,
  submitBook117: vi.fn(),
  reverseBook117: vi.fn(),
}));

const a = {
  snapshot: { itemsCents: 1560, clientId: 'clienta-vieja' }, folio: null, version: 'v1', option: 'b',
  answeredAt: '2026-01-01T10:00:00.000Z', name: 'Prueba', size: '', job: '', channel: 'WhatsApp', percent: 50, photoKey: null,
};
const r = {
  delivery: {
    shifts: [{ id: 's', label: 'Mañana', weekdays: [0, 1, 2, 3, 4, 5, 6], start: '10:00', end: '14:00' }],
    zones: [{ id: 'z', name: 'Centro', suggestedCents: 0 }], noDeliveryDates: [],
  },
  leadHours: 24,
};

let hook: ReturnType<typeof useBooking117>;
function Probe({ props }: { props: ReviewProps117 }) {
  hook = useBooking117(props);
  return null;
}
const screen = fakeScreen(() => {});
const settle = async () => {
  for (let round = 0; round < 20; round += 1) await act(async () => { await Promise.resolve(); });
};

function makeProps() {
  const store = new MemoryRecordStore();
  let next = 0;
  const newId = () => `id-${++next}`;
  const engine = new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'device-1', deviceCode: 'D1' }, newId);
  const deps = { store, engine, author: 'uid-ficticio', now: () => '2026-01-01T10:00:00.000Z', newId };
  const control = { fail: false };
  const props: ReviewProps117 = {
    port: { deps, current: () => true } as unknown as ReviewProps117['port'],
    ctx: { key: 'ctx-1', data: { workshop: 'taller-ficticio', sessionKey: 'scope-1' } } as unknown as Catalog117,
    proposal: 'propuesta-1', base: {},
    photos: {} as ReviewProps117['photos'], night: false, big: false, current: () => true,
    reserve: async () => null, write: async () => null,
    mutate: async (work) => (control.fail ? null : await work(deps, () => true)),
    close() {},
  };
  return { props, store, control };
}

beforeEach(() => {
  vi.clearAllMocks();
  mocked.read.mockResolvedValue({ a, r, existing: null, clients: [], orderDays: {}, orderHours: {} });
});

describe('Apartar v1.18 alta explícita de clienta', () => {
  it('si el alta falla conserva lo escrito, y al reintentar crea una sola ficha con teléfono opcional en Facebook', async () => {
    const { props, store, control } = makeProps();
    await screen.mount(() => createElement(Probe, { props }));
    await settle();
    expect(hook.busy).toBe(false);

    control.fail = true;
    let result: Awaited<ReturnType<typeof hook.createClientForBooking>> | null = null;
    await act(async () => {
      result = await hook.createClientForBooking({ name: 'Nueva Ficticia', phone: '', channel: 'facebook' });
    });
    expect(result).toMatchObject({ status: 'error' });
    expect((await loadQuotes(store)).clients).toHaveLength(0);

    control.fail = false;
    await act(async () => {
      result = await hook.createClientForBooking({ name: 'Nueva Ficticia', phone: '', channel: 'facebook' });
    });
    expect(result).toMatchObject({ status: 'saved' });
    const clients = (await loadQuotes(store)).clients;
    expect(clients).toMatchObject([{ name: 'Nueva Ficticia', phone: null, channel: 'facebook' }]);
    expect((await store.listPending()).filter((entry) => entry.op.entity === 'client')).toHaveLength(1);
  });

  it('un segundo dispositivo con el mismo teléfono recibe la ficha existente sin crear otra', async () => {
    const { props, store } = makeProps();
    await screen.mount(() => createElement(Probe, { props }));
    await settle();
    let first: Awaited<ReturnType<typeof hook.createClientForBooking>> | null = null;
    await act(async () => {
      first = await hook.createClientForBooking({ name: 'Nueva Ficticia', phone: '5550000001', channel: 'whatsapp' });
    });
    expect(first).toMatchObject({ status: 'saved' });

    // Segundo dispositivo: ve la ficha ya sincronizada en su propio almacén.
    const other = makeProps();
    await other.store.applyPullPage(await store.listRecords(), {});
    const otherProps = { ...props, port: { deps: other.props.port.deps, current: () => true } as unknown as ReviewProps117['port'] };
    await screen.mount(() => createElement(Probe, { props: otherProps }));
    await settle();
    let second: Awaited<ReturnType<typeof hook.createClientForBooking>> | null = null;
    await act(async () => {
      second = await hook.createClientForBooking({ name: 'Otra Ficticia', phone: '5550000001', channel: 'whatsapp' });
    });
    expect(second).toMatchObject({ status: 'duplicate', client: { name: 'Nueva Ficticia' } });
    expect((await loadQuotes(other.store)).clients).toHaveLength(1);
  });
});
