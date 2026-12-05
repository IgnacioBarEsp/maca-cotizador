import { describe, expect, it, vi } from 'vitest';
import { planReminders } from '../order/notifications';
import { planSpecialDateReminders } from '../specialDates/notifications';
import { listenForOrderReminder, listenForSpecialDateReminder, orderNotificationPlatform, specialDateNotificationPlatform } from './notifications.native';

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

  it('aisla avisos de fechas especiales y no consume ni borra avisos de pedidos (#135)', async () => {
    mocks.schedule.mockClear();
    mocks.dismiss.mockClear();
    mocks.clearLast.mockClear();
    mocks.listen.mockReset();
    mocks.getLast.mockReset();
    mocks.permission.mockResolvedValue({ granted: true });

    const response = (identifier: string, actionIdentifier = 'default', data: Record<string, unknown> = {}) => ({
      actionIdentifier, notification: { request: { identifier, content: { data } } },
    });
    const remove = vi.fn();
    const onSpecial = vi.fn();
    const onOrder = vi.fn();
    mocks.listen.mockReturnValue({ remove });
    mocks.getLast.mockReturnValue(response('maca-fechas-dia-muertos-2026-11-02', 'default', { kind: 'special-date', dateId: 'dia-muertos', name: 'Día de Muertos' }));

    const stopSpecial = listenForSpecialDateReminder(onSpecial);
    const stopOrder = listenForOrderReminder(onOrder);
    expect(onSpecial).toHaveBeenCalledExactlyOnceWith({ dateId: 'dia-muertos', name: 'Día de Muertos', date: undefined });
    expect(onOrder).not.toHaveBeenCalled();

    const notifyOrder = mocks.listen.mock.calls[1]![0];
    notifyOrder(response('maca-fechas-navidad-2026-12-25', 'default', { name: 'Navidad' }));
    expect(onOrder).not.toHaveBeenCalled();
    expect(mocks.clearLast).toHaveBeenCalledTimes(1);
    stopSpecial();
    stopOrder();

    const [reminder] = planSpecialDateReminders([{ id: 'dia-muertos', name: 'Día de Muertos', month: 11, day: 2 }], new Date('2026-10-20T14:00:00Z'));
    await specialDateNotificationPlatform.permission(true);
    await specialDateNotificationPlatform.schedule(reminder!);
    expect(mocks.channel).toHaveBeenCalledWith('fechas-especiales', expect.objectContaining({ lockscreenVisibility: 0 }));
    expect(mocks.schedule).toHaveBeenCalledWith(expect.objectContaining({
      identifier: reminder!.id,
      trigger: { type: 'date', date: reminder!.at, channelId: 'fechas-especiales' },
    }));

    mocks.getShown.mockResolvedValue([
      { request: { identifier: 'maca-pedidos-1795971600000-1-1', content: { data: { orderIds: ['o1'] } } } },
      { request: { identifier: 'maca-fechas-otra-2026-10-01', content: { data: { name: 'Otra', date: '2026-10-01' } } } },
    ]);
    await specialDateNotificationPlatform.clearDelivered([reminder!]);
    expect(mocks.dismiss).toHaveBeenCalledExactlyOnceWith('maca-fechas-otra-2026-10-01');
  });
});
