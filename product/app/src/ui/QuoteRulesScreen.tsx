import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { localDate } from '../../../shared/src/domain/quote';
import { parseCount } from '../catalog/format';
import { saveFactors } from '../catalog/repository';
import type { SessionApi } from '../shell/useSession';
import { Icon } from './art';
import { DeliveryScreen } from './DeliveryScreen';
import { deliverySummary, rulesOf, zonesSummary } from './deliveryRules';
import { BackBar, Body, Button, Field, Notice, scalableSize, Screen, Tap, Title, useBack } from './kit';
import { BowRule } from './OrderKit';
import { quoteRuleValues } from './settingsRows';
import { color, space, TARGET, type } from './theme';
import { ZonesScreen } from './ZonesScreen';

export function QuoteRulesScreen({ api, onDone, onOpenOrders }: { api: SessionApi; onDone: () => void; onOpenOrders?: () => void }) {
  // P-11 (#95, F-18): the delivery rules open from here, each in its own screen, and come back to Reglas.
  const [page, setPage] = useState<'dias' | 'zonas' | null>(null);
  const editable = api.catalog?.settingsEditable ?? false;
  const { validDays, depositPercent } = quoteRuleValues(api.quoteData);
  const [enteredDays, setEnteredDays] = useState<string | null>(null);
  const [enteredDeposit, setEnteredDeposit] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const writing = useRef(false);
  const days = parseCount(enteredDays ?? String(validDays), 60);
  const deposit = parseCount(enteredDeposit ?? String(depositPercent), 100, 0);
  const back = () => { if (!writing.current) onDone(); };
  useBack(back, api.phase === 'lista' && page === null);
  const delivery = rulesOf(api.orderData);
  if (page === 'dias') return <DeliveryScreen api={api} onDone={() => setPage(null)} onOpenOrders={onOpenOrders} />;
  if (page === 'zonas') return <ZonesScreen api={api} onDone={() => setPage(null)} />;

  async function save() {
    if (days === null || deposit === null || writing.current) return;
    writing.current = true;
    setSaving(true);
    setSaved(false);
    try {
      const ok = await api.change(async (deps) => {
        await saveFactors(deps, undefined, {
          quoteValidDays: enteredDays === null ? undefined : days,
          depositPercent: enteredDeposit === null ? undefined : deposit,
        });
        return true;
      });
      if (ok) {
        setEnteredDays(null);
        setEnteredDeposit(null);
        setSaved(true);
      }
    } finally {
      writing.current = false;
      setSaving(false);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: color.cream }}>
      <BackBar label="Ajustes" onPress={back} />
      <Screen>
        <Title>Reglas de tus cotizaciones</Title>
        <BowRule />
        {api.message !== '' && <Notice tone="error">{api.message}</Notice>}
        {saved && <Notice>Guardé la vigencia y el anticipo de tus cotizaciones.</Notice>}
        {editable ? <>
          <Field plain label="Días de vigencia" value={enteredDays ?? String(validDays)} inputMode="numeric" enterKeyHint="next"
            editable={!saving} error={days === null ? 'Escribe de 1 a 60 días.' : null} onChangeText={(value) => { setSaved(false); setEnteredDays(value); }} />
          <Field plain label="Anticipo para reservar (%)" value={enteredDeposit ?? String(depositPercent)} inputMode="numeric" enterKeyHint="done"
            editable={!saving} error={deposit === null ? 'Escribe de 0 a 100.' : null} onChangeText={(value) => { setSaved(false); setEnteredDeposit(value); }} />
          <Button label={saving ? 'Guardando' : 'Guardar reglas'} onPress={() => void save()}
            disabled={saving || days === null || deposit === null || (enteredDays === null && enteredDeposit === null)} />
        </> : <>
          <Body>Vigencia de {validDays} días</Body>
          <Body>Anticipo para reservar: {depositPercent} %</Body>
          <Notice>Entra con tu cuenta en «Tu cuenta y este teléfono» para cambiar estas reglas.</Notice>
        </>}
        <View style={styles.rows}>
          {[
            { id: 'dias' as const, title: 'Días y horas de envío', detail: deliverySummary(delivery, localDate(new Date())) },
            { id: 'zonas' as const, title: 'Zonas de envío', detail: zonesSummary(delivery.zones) },
          ].map(({ id, title, detail }) => (
            <Tap key={id} wide instant style={styles.row} accessibilityLabel={`${title}. ${detail}`}
              onPress={() => { if (!writing.current) { api.setMessage(''); setSaved(false); setPage(id); } }}>
              <View style={styles.copy}>
                <Text style={styles.heading}>{title}</Text>
                <Text style={styles.small}>{detail}</Text>
              </View>
              <Icon name="chevron" size={14} tint={color.muted} />
            </Tap>
          ))}
        </View>
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  rows: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: color.line },
  row: { minHeight: TARGET, paddingVertical: space.md, flexDirection: 'row', alignItems: 'center', gap: space.sm, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.line },
  copy: { flex: 1, minWidth: 0, gap: 2 },
  heading: { ...type.heading, fontSize: scalableSize(type.heading.fontSize), lineHeight: scalableSize(type.heading.lineHeight) },
  small: { ...type.small, fontSize: scalableSize(type.small.fontSize), lineHeight: scalableSize(type.small.lineHeight) },
});
