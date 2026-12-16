// Zonas y costos (#416, 5.2; P-11, #95, F-18): cada zona con su costo sugerido. Una zona con pedidos se puede quitar: cada
// pedido conserva su costo y su dirección. Quitar deja «Deshacer» en el aviso.
import { randomUUID } from 'expo-crypto';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Plus } from 'lucide-react-native';
import { MAX_ZONES, planZoneRemove, type DeliveryZone } from '../../../shared/src/domain/delivery';
import { SHORT_TEXT_MAX } from '../../../shared/src/domain/dictionary';
import type { DeliveryQuestion } from '../../../shared/src/protocol/delivery-sync';
import { parseMoney } from '../catalog/format';
import type { SessionApi } from '../shell/useSession';
import { QuestionLine, RuleSheet, useDeliveryWrites } from './DeliverySheets';
import { isZoneQuestion, rulesOf } from './deliveryRules';
import { pricingMoney } from './pricingPreview';
import { SettingsPage } from './SettingsPage';
import { SystemButton } from './system/Button';
import { ListRow } from './system/ListRow';
import { Notice } from './system/Notice';
import { useSystem } from './system/SystemProvider';
import { SystemField } from './system/TextField';
import { useToast } from './system/Toast';
import { useControlFocus } from './UndoLine';

export function ZonesScreen({ api, backLabel, onBack, onOpenAccount }: { api: SessionApi; backLabel: string; onBack: () => void; onOpenAccount?: () => void }) {
  const { c, t } = useSystem();
  const toast = useToast();
  const writes = useDeliveryWrites(api);
  const editable = api.catalog?.settingsEditable ?? false;
  const rules = rulesOf(api.orderData);
  const full = rules.zones.length >= MAX_ZONES;
  const [open, setOpen] = useState<DeliveryZone | 'new' | null>(null);
  const { control, focus } = useControlFocus();

  const questions = api.deliveryQuestions.map((question) => ({ question, index: question.id })).filter(({ question }) => isZoneQuestion(question.conflict));
  const rowQuestion = (id: string) => questions.filter(({ question }) => question.conflict.kind !== 'full' && question.conflict.id === id);
  const loose = questions.filter(({ question: { conflict } }) => conflict.kind === 'full' || !rules.zones.some((zone) => zone.id === conflict.id));
  const answer = (id: number, choice: 'theirs' | 'mine') => void writes.answer(id, choice);

  async function remove(zone: DeliveryZone) {
    setOpen(null);
    const index = rules.zones.indexOf(zone);
    if (!await writes.save([planZoneRemove(rules, zone.id).op])) return;
    toast.show({ text: zone.name.length <= 30 ? `Quitaste ${zone.name}.` : 'Quitaste esa zona.', onUndo: () => void writes.save([{ kind: 'zone-restore', zone, index }]) });
  }

  return (
    <SettingsPage title="Zonas y costos" backLabel={backLabel} onBack={() => { if (!writes.busy) { api.setMessage(''); onBack(); } }}
      footer={editable ? <SystemButton icon={Plus} label="Agregar zona" disabled={writes.busy || full} reason={full ? `Ya tienes ${MAX_ZONES} zonas. Quita una para agregar otra.` : undefined}
        onPress={() => { api.setMessage(''); setOpen('new'); }} /> : undefined}>
      {api.message !== '' && open === null ? <Notice tone="terracota" text={api.message} /> : null}
      {!editable ? <Notice text="Entra con tu cuenta para cambiar las zonas." action={onOpenAccount && { label: 'Entrar', onPress: onOpenAccount }} /> : null}
      <Text style={[t.meta, { color: c.meta }]}>El costo de cada zona se sugiere en el pedido; ahí se puede cambiar.</Text>
      {loose.map(({ question, index }) => <QuestionLine key={index} question={question} index={index} busy={writes.busy} onAnswer={answer} />)}
      <View>
        {rules.zones.length === 0 ? <Text style={[t.body, { color: c.ink }]}>Todavía no hay zonas.</Text> : null}
        {rules.zones.map((zone) => (
          <View key={zone.id}>
            <ListRow controlRef={control(zone.id)} title={zone.name} value={pricingMoney(zone.suggestedCents)} onPress={editable ? () => { api.setMessage(''); setOpen(zone); } : undefined} />
            {rowQuestion(zone.id).map(({ question, index }) => <QuestionLine key={index} question={question} index={index} busy={writes.busy} onAnswer={answer} />)}
          </View>
        ))}
      </View>
      {open && <ZoneSheet api={api} zone={open === 'new' ? null : open} count={rules.zones.length}
        questions={open === 'new' ? [] : rowQuestion(open.id)}
        onClose={() => setOpen(null)} onRemove={(zone) => void remove(zone)} onSaved={(id) => { setOpen(null); focus(id); }} />}
    </SettingsPage>
  );
}

function ZoneSheet({ api, zone, count, questions, onClose, onRemove, onSaved }: {
  api: SessionApi; zone: DeliveryZone | null; count: number; questions: { question: DeliveryQuestion; index: number }[];
  onClose: () => void; onRemove: (zone: DeliveryZone) => void; onSaved: (id: string) => void;
}) {
  const writes = useDeliveryWrites(api);
  const [name, setName] = useState(zone?.name ?? '');
  const [cost, setCost] = useState(zone ? pricingMoney(zone.suggestedCents).replace('$', '') : '');
  const [problem, setProblem] = useState<{ at: 'name' | 'cost'; text: string } | null>(null);

  async function save() {
    const cents = parseMoney(cost);
    if (!name.trim()) return setProblem({ at: 'name', text: 'Escribe el nombre de la zona.' });
    if (cents === null) return setProblem({ at: 'cost', text: 'Escribe el costo, como 90 o 125.50.' });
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
        <SystemButton label="Guardar" busy={writes.busy} busyLabel="Guardando…" onPress={() => void save()} />
        {zone ? <SystemButton level="terciario" destructive label="Quitar zona" disabled={writes.busy} onPress={() => onRemove(zone)} /> : null}
      </>}>
      {questions.map(({ question, index }) => (
        <QuestionLine key={index} question={question} index={index} busy={writes.busy} onAnswer={(at, choice) => void writes.answer(at, choice)} />
      ))}
      <SystemField label="Nombre" value={name} editable={!writes.busy} maxLength={SHORT_TEXT_MAX} autoFocus={!zone} error={problem?.at === 'name' ? problem.text : null}
        onChangeText={(text) => { setName(text); setProblem(null); }} />
      <SystemField label="Costo sugerido" prefix="$" value={cost} editable={!writes.busy} error={problem?.at === 'cost' ? problem.text : null}
        onChangeText={(text) => { setCost(text); setProblem(null); }} />
      {api.message !== '' ? <Notice tone="terracota" text={api.message} /> : null}
    </RuleSheet>
  );
}
