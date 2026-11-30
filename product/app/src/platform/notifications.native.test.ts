import { describe, expect, it, vi } from 'vitest';
import { planReminders } from '../order/notifications';
import { orderNotificationPlatform } from './notifications.native';

const mocks = vi.hoisted(() => ({ schedule: vi.fn(), channel: vi.fn(), getShown: vi.fn(), dismiss: vi.fn() }));
vi.mock('react-native', () => ({ Platform: { OS: 'android' } }));
vi.mock('expo-notifications', () => ({
  setNotificationHandler() {}, AndroidImportance: { DEFAULT: 3 }, AndroidNotificationVisibility: { PRIVATE: 0 },
  SchedulableTriggerInputTypes: { DATE: 'date' }, setNotificationChannelAsync: mocks.channel,
  getPermissionsAsync: async () => ({ granted: true }), scheduleNotificationAsync: mocks.schedule,
  getPresentedNotificationsAsync: mocks.getShown, dismissNotificationAsync: mocks.dismiss,
}));

describe('avisos que se entregan a Android', () => {
  it('programa sólo conteo y ordinal en el canal privado y limpia sólo los avisos propios', async () => {
    const now = new Date('2026-11-29T14:00:00Z');
    const privateOrder = { state: 'confirmado', practice: false, deliveryDate: '2026-11-29', shiftId: 'TURNO_CENTINELA',
      clientId: 'CLIENTE_CENTINELA', recipientPhone: 'TELEFONO_CENTINELA', address: 'DOMICILIO_CENTINELA' } as const;
    const [reminder] = planReminders([privateOrder], [{ id: privateOrder.shiftId, start: '12:30' }], now);
    await orderNotificationPlatform.permission(true);
    await orderNotificationPlatform.schedule(reminder!);
    expect(mocks.channel).toHaveBeenCalledWith('pedidos', expect.objectContaining({ lockscreenVisibility: 0 }));
    expect(mocks.schedule).toHaveBeenCalledExactlyOnceWith({ identifier: reminder!.id, content: {
      title: 'Pedidos de MACA', body: '1 pedido en el próximo turno.', data: { count: 1, shift: 1 },
    }, trigger: { type: 'date', date: reminder!.at, channelId: 'pedidos' } });
    expect(JSON.stringify(mocks.schedule.mock.calls)).not.toContain('CENTINELA');
    mocks.getShown.mockResolvedValue([{ request: { identifier: reminder!.id } }, { request: { identifier: 'otro-aviso' } }]);
    await orderNotificationPlatform.clearDelivered();
    expect(mocks.dismiss).toHaveBeenCalledExactlyOnceWith(reminder!.id);
  });
});
