// Paso 10 (#416, F3): el pedido quedó apartado. Dice el día y el turno, lo que falta, y ofrece mandar el comprobante.
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatMoney, formatShopClockTime } from '../catalog/format';
import { paymentSummary } from '../order/payments';
import type { OrderRecord } from '../order/repository';
import type { SessionApi } from '../shell/useSession';
import { useBack } from './kit';
import { StaleViewNotice } from './StaleViewNotice';
import { SystemButton } from './system/Button';
import { dayTitle } from './system/calendar';
import { DoneMark } from './system/DoneMark';
import { useSystem } from './system/SystemProvider';
import { TopBar } from './system/TopBar';
import { spacing } from './system/tokens';

export function ReservedScreen({ api, order, backLabel, onBack, onReceipt, onOrder }: {
  api: SessionApi; order: OrderRecord; backLabel: string; onBack: () => void; onReceipt: () => void; onOrder: () => void;
}) {
  const { c, t } = useSystem();
  const insets = useSafeAreaInsets();
  const client = api.quoteData?.clients.find(({ id }) => id === order.clientId);
  const shift = api.orderData?.shifts.find(({ id }) => id === order.shiftId)?.label;
  const { balance } = paymentSummary(order.totalCents, (api.orderData?.payments ?? []).filter(({ orderId }) => orderId === order.id));
  const when = [dayTitle(order.deliveryDate), shift ?? (order.deliveryTime ? formatShopClockTime(order.deliveryTime) : null)].filter(Boolean).join(' · ');
  useBack(onBack, api.phase === 'lista');
  return (
    <View style={[styles.flex, { backgroundColor: c.bg }]}>
      <TopBar backLabel={backLabel} onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content}>
        <DoneMark />
        <View style={styles.words} accessibilityLiveRegion="polite">
          <Text accessibilityRole="header" style={[t.screenTitle, styles.center, { color: c.ink }]}>Apartado</Text>
          <Text style={[t.rowTitle, styles.center, { color: c.ink }]}>{when}</Text>
          <Text style={[t.body, styles.center, { color: c.meta }]}>{[order.description, client?.name].filter(Boolean).join(' · ')}</Text>
          {api.viewStale ? null : (
            <Text style={[t.body, styles.center, { color: c.meta }]}>
              {order.state === 'pendiente_anticipo' ? `Falta el anticipo. En total debe ${formatMoney(balance)}.` : balance > 0 ? `Falta cobrar ${formatMoney(balance)}.` : 'Ya está pagado.'}
            </Text>
          )}
        </View>
        <StaleViewNotice api={api} />
      </ScrollView>
      <View style={[styles.footer, { borderTopColor: c.line, backgroundColor: c.surface, paddingBottom: spacing.s12 + insets.bottom }]}>
        <SystemButton label="Mandar comprobante" onPress={onReceipt} />
        <SystemButton level="terciario" label="Ver pedido" onPress={onOrder} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.s24, paddingHorizontal: spacing.page, paddingBottom: spacing.s32 },
  words: { gap: spacing.s8, alignSelf: 'stretch' },
  center: { textAlign: 'center' },
  footer: { borderTopWidth: 1, paddingHorizontal: spacing.page, paddingTop: spacing.s12, gap: spacing.s4 },
});
