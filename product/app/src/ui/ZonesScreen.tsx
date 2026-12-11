// «Zonas de envío» (P-11, #95, F-18): each zone with its suggested cost. A zone with orders can be removed: each order
// keeps its cost and its address. «Quitar zona» leaves «Deshacer» in its place until she leaves.
import { randomUUID } from 'expo-crypto';
import { useRef, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { MAX_ZONES, planZoneRemove, type DeliveryZone } from '../../../shared/src/domain/delivery';
import { SHORT_TEXT_MAX } from '../../../shared/src/domain/dictionary';
import type { DeliveryQuestion } from '../../../shared/src/protocol/delivery-sync';
import { parseMoney } from '../catalog/format';
import type { SessionApi } from '../shell/useSession';
import { Icon } from './art';
import { QuestionLine, RuleSheet, sheetStyles, useDeliveryWrites } from './DeliverySheets';
import { isZoneQuestion, rulesOf } from './deliveryRules';
import { BackBar, Button, Notice, scalableSize, Screen, Tap, TextAction, Title, useBack } from './kit';
import { SheetField } from './NewClientSheet';
import { BowRule } from './OrderKit';
import { pricingMoney } from './pricingPreview';
import { color, space, TARGET, type } from './theme';
import { UndoLine, useControlFocus } from './UndoLine';

export function ZonesScreen({ api, onDone }: { api: SessionApi; onDone: () => void }) {
  const writes = useDeliveryWrites(api);
  const editable = api.catalog?.settingsEditable ?? false;
  const rules = rulesOf(api.orderData);
  const [open, setOpen] = useState<DeliveryZone | 'new' | null>(null);
  const [gone, setGone] = useState<{ zone: DeliveryZone; index: number }[]>([]);
  const { control, focus } = useControlFocus();
  const back = () => { if (!writes.busy) { api.setMessage(''); onDone(); } };
  useBack(back, api.phase === 'lista' && open === null);

  const questions = api.deliveryQuestions.map((question, index) => ({ question, index })).filter(({ question }) => isZoneQuestion(question.conflict));
  const rowQuestion = (id: string) => questions.filter(({ question }) => question.conflict.kind !== 'full' && question.conflict.id === id);
  const loose = questions.filter(({ question: { conflict } }) => conflict.kind === 'full' || !rules.zones.some((zone) => zone.id === conflict.id));
  const rows = [
    ...rules.zones.map((zone, index) => ({ zone, gone: false, index, at: index })),
    ...gone.filter(({ zone }) => !rules.zones.some((entry) => entry.id === zone.id)).map(({ zone, index }) => ({ zone, gone: true, index, at: index - 0.5 })),
  ].sort((a, b) => a.at - b.at);
  const answer = (index: number, choice: 'theirs' | 'mine') => void writes.answer(index, choice);

  async function remove(zone: DeliveryZone) {
    setOpen(null);
    const plan = planZoneRemove(rules, zone.id);
    if (!await writes.save([plan.op])) return;
    setGone((current) => [...current, { zone, index: rules.zones.indexOf(zone) }]);
    focus(zone.id);
  }

  async function bringBack(zone: DeliveryZone, index: number) {
    if (!await writes.save([{ kind: 'zone-restore', zone, index }])) return;
    setGone((current) => current.filter((entry) => entry.zone.id !== zone.id));
    focus(zone.id);
  }

  return (
    <View style={styles.flex}>
      <BackBar label="Reglas" onPress={back} />
      <Screen>
        <Title>Zonas de envío</Title>
        <BowRule />
        {api.message !== '' && open === null && <Notice tone="error">{api.message}</Notice>}
        {!editable && <Notice>Entra con tu cuenta en «Tu cuenta y este teléfono» para cambiar las zonas.</Notice>}
        <Text style={styles.small}>El costo de cada zona se sugiere en el pedido; ahí se puede cambiar.</Text>
        {loose.map(({ question, index }) => <QuestionLine key={index} question={question} index={index} busy={writes.busy} onAnswer={answer} />)}
        <View>
          {rows.length === 0 && <Text style={styles.small}>Todavía no hay zonas.</Text>}
          {rows.map(({ zone, gone: removed, index }) => removed ? (
            <UndoLine key={zone.id} text={`Quitaste ${zone.name}.`} spoken={`volver a poner ${zone.name}`} controlRef={control(zone.id)}
              onUndo={() => void bringBack(zone, index)} />
          ) : (
            <View key={zone.id}>
              <Tap ref={control(zone.id)} wide instant style={styles.row} disabled={!editable} accessibilityLabel={`${zone.name}, ${pricingMoney(zone.suggestedCents)}`}
                onPress={() => { api.setMessage(''); setOpen(zone); }}>
                <Text style={[styles.name, styles.flexText]}>{zone.name}</Text>
                <Text style={styles.name}>{pricingMoney(zone.suggestedCents)}</Text>
                {editable && <Icon name="chevron" size={14} tint={color.muted} />}
              </Tap>
              {rowQuestion(zone.id).map(({ question, index: at }) => (
                <QuestionLine key={at} question={question} index={at} busy={writes.busy} onAnswer={answer} />
              ))}
            </View>
          ))}
          {editable && (rules.zones.length >= MAX_ZONES
            ? <Text style={styles.small}>Ya tienes {MAX_ZONES} zonas. Quita una para agregar otra.</Text>
            : (
              <Tap wide instant style={styles.add} accessibilityLabel="Agregar zona" disabled={writes.busy} onPress={() => { api.setMessage(''); setOpen('new'); }}>
                <Icon name="plus" size={18} tint={color.ink} />
                <Text style={styles.name}>Agregar zona</Text>
              </Tap>
            ))}
        </View>
      </Screen>
      {open && <ZoneSheet api={api} zone={open === 'new' ? null : open} count={rules.zones.length}
        questions={open === 'new' ? [] : rowQuestion(open.id)}
        onClose={() => setOpen(null)} onRemove={(zone) => void remove(zone)} onSaved={(id) => { setOpen(null); focus(id); }} />}
    </View>
  );
}

function ZoneSheet({ api, zone, count, questions, onClose, onRemove, onSaved }: {
  api: SessionApi; zone: DeliveryZone | null; count: number; questions: { question: DeliveryQuestion; index: number }[];
  onClose: () => void; onRemove: (zone: DeliveryZone) => void; onSaved: (id: string) => void;
}) {
  const writes = useDeliveryWrites(api);
  const [name, setName] = useState(zone?.name ?? '');
  const [cost, setCost] = useState(zone ? pricingMoney(zone.suggestedCents).replace('$', '') : '');
  const [problem, setProblem] = useState('');
  const nameInput = useRef<TextInput>(null);
  const costInput = useRef<TextInput>(null);

  async function save() {
    const cents = parseMoney(cost);
    if (!name.trim()) return setProblem('Escribe el nombre de la zona.');
    if (cents === null) return setProblem('Escribe el costo, como 90 o 125.50.');
    const to = { name: name.trim(), suggestedCents: cents };
    const id = zone?.id ?? randomUUID();
    const ok = await writes.save(zone
      ? [{ kind: 'zone-edit', id: zone.id, to, was: { name: zone.name, suggestedCents: zone.suggestedCents } }]
      : [{ kind: 'zone-add', zone: { id, ...to }, index: count }]);
    if (ok) onSaved(id);
  }

  return (
    <RuleSheet testID="delivery-zone-sheet" title={zone ? zone.name : 'Zona nueva'} busy={writes.busy} onClose={onClose}
      actions={<>
        <Button variant="outline" label={writes.busy ? 'Guardando…' : 'Guardar zona'} disabled={writes.busy} onPress={() => void save()} />
        {zone && <TextAction tone="danger" label="Quitar zona" disabled={writes.busy} onPress={() => onRemove(zone)} />}
      </>}>
      {questions.map(({ question, index }) => (
        <QuestionLine key={index} question={question} index={index} busy={writes.busy} onAnswer={(at, choice) => void writes.answer(at, choice)} />
      ))}
      <SheetField label="Nombre" inputRef={nameInput} textStyle={sheetStyles.written} value={name} editable={!writes.busy} maxLength={SHORT_TEXT_MAX}
        enterKeyHint="next" submitBehavior="submit" onSubmitEditing={() => costInput.current?.focus()}
        onChangeText={(text) => { setName(text); setProblem(''); }} />
      <SheetField label="Costo sugerido ($)" inputRef={costInput} textStyle={sheetStyles.written} value={cost} editable={!writes.busy} inputMode="decimal"
        enterKeyHint="done" onSubmitEditing={() => void save()} onChangeText={(text) => { setCost(text); setProblem(''); }} />
      <View accessibilityLiveRegion="polite">
        {problem !== '' && <Notice tone="error">{problem}</Notice>}
        {api.message !== '' && <Notice tone="error">{api.message}</Notice>}
      </View>
    </RuleSheet>
  );
}

const small = { ...type.small, fontSize: scalableSize(type.small.fontSize), lineHeight: scalableSize(type.small.lineHeight) };
const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: color.cream },
  flexText: { flex: 1, minWidth: 0 },
  row: { minHeight: TARGET, paddingVertical: space.md, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.line },
  name: { ...type.strong, fontSize: scalableSize(type.strong.fontSize), lineHeight: scalableSize(22) },
  small,
  add: { minHeight: TARGET, flexDirection: 'row', alignItems: 'center', gap: space.sm },
});
