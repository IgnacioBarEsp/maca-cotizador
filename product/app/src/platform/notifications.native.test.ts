import { describe, expect, it, vi } from 'vitest';
import { planReminders } from '../order/notifications';
import { listenForOrderReminder, orderNotificationPlatform } from './notifications.native';

const mocks = vi.hoisted(() => ({
  schedule: vi.fn(), channel: vi.fn(), getShown: vi.fn(), dismiss: vi.fn(),
  listen: vi.fn(), getLast: vi.fn(), clearLast: vi.fn(),
  permission: vi.fn(), request: vi.fn(),
}));
vi.mock('react-native', () => ({ Platform: { OS: 'android' } }));
vi.mock('expo-notifications', () => ({
  setNotificationHandler() {}, AndroidImportance: { DEFAULT: 3 }, AndroidNotificationVisibility: { PRIVATE: 0 },
  SchedulableTriggerInputTypes: { DATE: 'date' }, setNotificationChannelAsync: mocks.channel,
  getPermissionsAsync: mocks.permission, requestPermissionsAsync: mocks.request, scheduleNotificationAsync: mocks.schedule,
  getPresentedNotificationsAsync: mocks.getShown, dismissNotificationAsync: mocks.dismiss,
  DEFAULT_ACTION_IDENTIFIER: 'default', addNotificationResponseReceivedListener: mocks.listen,
  getLastNotificationResponse: mocks.getLast, clearLastNotificationResponse: mocks.clearLast,
}));

describe('avisos que se entregan a Android', () => {
  it('entrega al abrir la app y al tocar un aviso propio, e ignora el resto', () => {
    const response = (identifier: string, actionIdentifier = 'default', orderIds?: string[]) => ({
      actionIdentifier, notification: { request: { identifier, content: { data: { orderIds } } } },
    });
    const remove = vi.fn();
    const onOpen = vi.fn();
    mocks.listen.mockReturnValue({ remove });
    mocks.getLast.mockReturnValue(response('maca-pedidos-1795971600000-1-1', 'default', ['pedido-ficticio']));
    const stop = listenForOrderReminder(onOpen);
    const notify = mocks.listen.mock.calls[0]![0];
    notify(response('otro-aviso'));
    notify(response('maca-pedidos-1795971600000-1-2', 'descartar'));
    notify(response('maca-pedidos-1795971600000-1-3'));
    expect(onOpen.mock.calls).toEqual([[['pedido-ficticio']], [[]]]);
    expect(mocks.clearLast).toHaveBeenCalledTimes(2);
    stop();
    expect(remove).toHaveBeenCalledOnce();
  });

  it('programa sólo conteo y ordinal en el canal privado y limpia sólo los avisos propios', async () => {
    mocks.permission.mockResolvedValue({ granted: true });
    const now = new Date('2026-11-29T14:00:00Z');
    const privateOrder = { id: 'pedido-ficticio', state: 'confirmado', practice: false, deliveryDate: '2026-11-29', shiftId: 'TURNO_CENTINELA',
      clientId: 'CLIENTE_CENTINELA', recipientPhone: 'TELEFONO_CENTINELA', address: 'DOMICILIO_CENTINELA' } as const;
    const [reminder] = planReminders([privateOrder], [{ id: privateOrder.shiftId, start: '12:30' }], now);
    await orderNotificationPlatform.permission(true);
    await orderNotificationPlatform.schedule(reminder!);
    expect(mocks.channel).toHaveBeenCalledWith('pedidos', expect.objectContaining({ lockscreenVisibility: 0 }));
    expect(mocks.schedule).toHaveBeenCalledExactlyOnceWith({ identifier: reminder!.id, content: {
      title: 'Pedidos de MACA', body: '1 pedido en el próximo turno.', data: { count: 1, shift: 1, orderIds: [privateOrder.id] },
    }, trigger: { type: 'date', date: reminder!.at, channelId: 'pedidos' } });
    expect(JSON.stringify(mocks.schedule.mock.calls)).not.toContain('CENTINELA');
    mocks.getShown.mockResolvedValue([
      { request: { identifier: reminder!.id, content: { data: { orderIds: ['pedido-antiguo'] } } } },
      { request: { identifier: 'otro-aviso' } },
    ]);
    await orderNotificationPlatform.clearDelivered([reminder!]);
    expect(mocks.dismiss).toHaveBeenCalledExactlyOnceWith(reminder!.id);
    mocks.dismiss.mockClear();
    mocks.getShown.mockResolvedValue([{ request: { identifier: reminder!.id, content: reminder!.content } }]);
    await orderNotificationPlatform.clearDelivered([reminder!]);
    expect(mocks.dismiss).not.toHaveBeenCalled();
  });

  it('pide permiso al activar únicamente cuando el teléfono aún no decidió', async () => {
    mocks.permission.mockResolvedValue({ granted: false, status: 'undetermined', canAskAgain: true });
    mocks.request.mockResolvedValue({ granted: true });
    await expect(orderNotificationPlatform.permission(false)).resolves.toBe(false);
    expect(mocks.request).not.toHaveBeenCalled();
    await expect(orderNotificationPlatform.permission(true)).resolves.toBe(true);
    mocks.permission.mockResolvedValue({ granted: false, status: 'denied', canAskAgain: true });
    await expect(orderNotificationPlatform.permission(true)).resolves.toBe(false);
    mocks.permission.mockResolvedValue({ granted: true, status: 'granted', canAskAgain: true });
    await expect(orderNotificationPlatform.permission(true)).resolves.toBe(true);
    expect(mocks.request).toHaveBeenCalledTimes(1);
  });
});
