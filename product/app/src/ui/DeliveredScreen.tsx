// El final del paso 12 (#416, F4): entregado. Dice si quedó pagado y ofrece avisarle a la clienta.
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatMoney } from '../catalog/format';
import { paymentSummary } from '../order/payments';
import type { OrderRecord } from '../order/repository';
import { shareQuoteText } from '../platform/share';
import { shareFeedback } from '../platform/share-result';
import type { SessionApi } from '../shell/useSession';
import { useBack } from './kit';
import { clientNews, newsLabel } from '../order/stage';
import { StaleViewNotice } from './StaleViewNotice';
import { SystemButton } from './system/Button';
import { DoneMark } from './system/DoneMark';
import { Notice } from './system/Notice';
import { useSystem } from './system/SystemProvider';
import { TopBar } from './system/TopBar';
import { spacing } from './system/tokens';

export function DeliveredScreen({ api, order, backLabel, onBack, onOrder }: {
  api: SessionApi; order: OrderRecord; backLabel: string; onBack: () => void; onOrder: () => void;
}) {
  const { c, t } = useSystem();
  const insets = useSafeAreaInsets();
  const [feedback, setFeedback] = useState('');
  const client = api.quoteData?.clients.find(({ id }) => id === order.clientId)?.name ?? null;
  const { balance } = paymentSummary(order.totalCents, (api.orderData?.payments ?? []).filter(({ orderId }) => orderId === order.id));
  const tell = newsLabel(client);
  useBack(onBack, api.phase === 'lista');
  const share = async () => {
    setFeedback('');
    setFeedback(shareFeedback(await shareQuoteText(clientNews(order, client))));
  };
  return (
    <View style={[styles.flex, { backgroundColor: c.bg }]}>
      <TopBar backLabel={backLabel} onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content}>
        <DoneMark />
        <View style={styles.words} accessibilityLiveRegion="polite">
          <Text accessibilityRole="header" style={[t.screenTitle, styles.center, { color: c.ink }]}>Entregado</Text>
          <Text style={[t.body, styles.center, { color: c.meta }]}>{[order.description, client].filter(Boolean).join(' · ')}</Text>
          {api.viewStale ? null : (
            <Text style={[t.rowTitle, styles.center, { color: balance > 0n ? c.ink : c.salvia }]}>
              {balance > 0n ? `Falta cobrar ${formatMoney(balance)}. Está en «Por cobrar».` : 'Pagado completo'}
            </Text>
          )}
        </View>
        <StaleViewNotice api={api} />
        {feedback ? <Notice text={feedback} /> : null}
      </ScrollView>
      <View style={[styles.footer, { borderTopColor: c.line, backgroundColor: c.surface, paddingBottom: spacing.s12 + insets.bottom }]}>
        {tell ? <SystemButton label={tell} onPress={share} /> : <SystemButton label="Listo" onPress={onBack} />}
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
