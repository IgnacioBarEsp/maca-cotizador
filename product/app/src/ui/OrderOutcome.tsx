// Cancelar un pedido: qué se acordó con lo pagado y una nota opcional. Es una hoja del detalle (#416, F4).
import { StyleSheet, Text, View } from 'react-native';
import { CANCEL_OUTCOMES, type CancelOutcome } from '../../../shared/src/domain/order';
import { ORDERS_PAUSED } from '../../../shared/src/protocol/engine';
import { CANCEL_OUTCOME_NAMES } from '../order/receipt';
import type { OrderRecord } from '../order/repository';
import { cancelOrder } from '../order/state';
import type { SessionApi } from '../shell/useSession';
import { useSheetState } from './sheet';
import { screenMessage } from './StaleViewNotice';
import { SystemButton } from './system/Button';
import { Chip } from './system/Chips';
import { Notice } from './system/Notice';
import { useSystem } from './system/SystemProvider';
import { SystemField } from './system/TextField';
import { spacing } from './system/tokens';

export const OUTCOMES: Record<CancelOutcome | '', string> = { '': '', ...CANCEL_OUTCOME_NAMES };

export function OrderOutcome({ api, order, busy, run, onBack, paidLabel }: {
  api: SessionApi; order: OrderRecord; busy: boolean; run: (action: () => Promise<boolean | null>) => void; onBack: () => void; paidLabel?: string;
}) {
  const { c, t } = useSystem();
  const [note, setNote] = useSheetState('cancel.note', '');
  const [outcome, setOutcome] = useSheetState<CancelOutcome | ''>('cancel.outcome', '');
  // Astra R2 (2): with the view not read again, money here may be old: none is shown and nothing is confirmed.
  const stale = api.viewStale === true;
  const locked = busy || !api.ordersEnabled || stale;
  return (
    <View style={styles.form}>
      {!api.ordersEnabled ? <Notice tone="ocre" text={ORDERS_PAUSED} /> : null}
      <Text style={[t.body, { color: c.meta }]}>{[order.folio, stale ? null : paidLabel].filter(Boolean).join(' · ')}</Text>
      <View style={styles.group}>
        <Text style={[t.label, { color: c.meta }]}>¿Qué acordaste con lo pagado?</Text>
        <View accessibilityRole="radiogroup" accessibilityLabel="Acuerdo de cancelación" style={styles.chips}>
          {CANCEL_OUTCOMES.map((item) => <Chip key={item} role="radio" label={OUTCOMES[item]} selected={outcome === item} disabled={locked} onPress={() => setOutcome(item)} />)}
        </View>
      </View>
      {outcome === 'reembolso' ? <Text style={[t.body, { color: c.meta }]}>Haz la devolución por tu cuenta.</Text> : null}
      <SystemField label="Nota (opcional)" multiline editable={!locked} value={note} onChangeText={setNote} />
      {screenMessage(api.message) !== '' ? <Notice tone="terracota" text={api.message} /> : null}
      <SystemButton destructive label="Confirmar cancelación" disabled={locked || !outcome}
        reason={stale ? 'Se activa al volver a leer el pedido' : !outcome ? 'Elige qué acordaron' : undefined}
        onPress={() => { if (outcome) run(() => api.change((deps) => cancelOrder(deps, order, outcome, note))); }} />
      <SystemButton level="terciario" label="Conservar pedido" disabled={busy} onPress={onBack} />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.s16 },
  group: { gap: spacing.s8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s8 },
});
