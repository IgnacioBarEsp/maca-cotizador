// Precios (#416, 5.2): la lista de precios del taller, con los nombres que usan las floristas, y cada uno en su hoja:
// nombre, por cuánto se multiplica el costo y qué deja con un ramo de verdad. Guardar la hoja guarda el precio. Solo al
// revisar un cambio que chocó con otro teléfono los cambios se juntan hasta «Guardar estos precios».
import { randomUUID } from 'expo-crypto';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Plus } from 'lucide-react-native';
import { SHORT_TEXT_MAX } from '../../../shared/src/domain/dictionary';
import { factorFromPercent, isMultiplier, MAX_PRICES, PERCENT_LABEL, priceNameKey, type WorkshopPrice, type WorkshopPricing } from '../../../shared/src/domain/workshop-pricing';
import { changesPricing } from '../../../shared/src/protocol/types';
import { saveFactors } from '../catalog/repository';
import type { SessionApi } from '../shell/useSession';
import { promoDraftLabel } from '../specialDates/dates';
import { failedChangeNotice } from './deviceNotices';
import { shownPriceName } from './priceNames';
import { baseFirst, calculatorAmounts, compilePriceDraft, failedPricingDraft, firstPricingExample, pricingMoney, pricingSaveState, proposedPricing, withPriceBack } from './pricingPreview';
import { SettingsPage } from './SettingsPage';
import { SystemSheet } from './system/BottomSheet';
import { SystemButton } from './system/Button';
import { ConfirmSheet } from './system/ConfirmSheet';
import { ListRow } from './system/ListRow';
import { Notice } from './system/Notice';
import { SkeletonRows } from './system/Skeleton';
import { useSystem } from './system/SystemProvider';
import { SystemField } from './system/TextField';
import { useToast } from './system/Toast';
import { spacing } from './system/tokens';

/** Lo que se escribe en la hoja de un precio; `seen` son los precios que había al abrirla. */
interface Editing { key: number; price: WorkshopPrice; isNew: boolean; name: string; multiplier: string; seen: WorkshopPricing }
/** Un cambio de precios que no entró y espera que ella lo revise. */
interface Review { pricing: WorkshopPricing; seen: WorkshopPricing; note: string; changed: boolean; conflictId?: string; failedId?: string }

const readMultiplier = (text: string) => text.trim().replace(',', '.');

/** La lista con el precio de la hoja puesto, lista para guardar. */
function withEdited(pricing: WorkshopPricing, { price, isNew, name, multiplier }: Pick<Editing, 'price' | 'isNew' | 'name' | 'multiplier'>): WorkshopPricing {
  // Un nombre que no se tocó conserva el guardado, aunque se lea de otra forma («80 %»).
  const label = !isNew && name.trim() === shownPriceName(price) ? price.label : name.trim();
  const row = { ...price, label, multiplier: readMultiplier(multiplier) };
  const prices = isNew ? [...pricing.prices, row] : pricing.prices.map((entry) => entry.id === price.id ? row : entry);
  return compilePriceDraft({ pricing: { ...pricing, prices }, newIds: isNew ? [price.id] : [] });
}

/** Qué falta para guardar la hoja, en el campo que le toca. */
function editProblem(pricing: WorkshopPricing, editing: Editing): { at: 'name' | 'multiplier'; text: string } | null {
  const name = editing.name.trim();
  if (!name) return { at: 'name', text: 'Escribe cómo se llama el precio.' };
  if (!isMultiplier(readMultiplier(editing.multiplier))) return { at: 'multiplier', text: 'Escribe un número, como 2.6.' };
  const key = priceNameKey(name);
  if (pricing.prices.some((row) => row.id !== editing.price.id && (priceNameKey(shownPriceName(row)) === key || priceNameKey(row.label) === key))) {
    return { at: 'name', text: `Ya tienes un precio «${name}».` };
  }
  // Los nombres del aviso son los que ella ve: el de la hoja como lo escribió y los demás como están en la lista.
  const shown = new Map(pricing.prices.map((row) => [row.id, shownPriceName(row)]));
  const { notice, valid } = pricingSaveState(withEdited(pricing, editing), true, ({ id, label }) => id === editing.price.id ? name : shown.get(id) ?? label);
  return valid ? null : { at: 'multiplier', text: notice ?? 'Revisa el nombre y el número.' };
}

export interface SettingsScreenProps {
  api: SessionApi;
  backLabel: string;
  onBack: () => void;
  /** La promoción que preparó el aviso de una fecha: abre su precio ya escrito, sin guardarlo. */
  promo?: { key: string; name: string } | null;
  onPromoUsed?: () => void;
  onOpenAccount: () => void;
  onDirtyChange: (dirty: boolean) => void;
  leaving: boolean;
  onStay: () => void;
  onLeave: () => void;
}

export function SettingsScreen({ api, backLabel, onBack, promo = null, onPromoUsed, onOpenAccount, onDirtyChange, leaving, onStay, onLeave }: SettingsScreenProps) {
  const { c, t } = useSystem();
  const toast = useToast();
  const [editing, setEditing] = useState<Editing | null>(null);
  const [open, setOpen] = useState(false);
  const [review, setReview] = useState<Review | null>(null);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const writing = useRef(false);
  const opened = useRef(0);
  const usedPromo = useRef<string | null>(null);
  const { catalog } = api;
  const latest = useRef(api);
  latest.current = api;
  const reviewChanged = review?.changed ?? false;
  useEffect(() => { onDirtyChange(reviewChanged); }, [reviewChanged]);

  const pricing = review?.pricing ?? catalog?.pricing;
  const seen = review?.seen ?? catalog?.storedPricing ?? catalog?.pricing;
  const editable = Boolean(catalog?.settingsEditable) && !saving;
  const full = (pricing?.prices.length ?? 0) >= MAX_PRICES;

  function edit(price: WorkshopPrice, start: Partial<Pick<Editing, 'isNew' | 'name' | 'multiplier'>> = {}) {
    if (!seen) return;
    api.setMessage('');
    setNote('');
    setEditing({ key: ++opened.current, price, isNew: false, name: shownPriceName(price), multiplier: price.multiplier, seen, ...start });
    setOpen(true);
  }

  function add(name = '', isPromo = false) {
    if (!pricing || full) return;
    const last = [...pricing.prices].sort(baseFirst).at(-1);
    edit({ id: randomUUID(), label: name, multiplier: last?.multiplier ?? '2', percent: '100', isBase: false, isPromo }, { isNew: true, name, multiplier: isPromo ? last?.multiplier ?? '2' : '' });
  }

  useEffect(() => {
    if (!promo || !pricing || saving || api.phase !== 'lista' || usedPromo.current === promo.key) return;
    usedPromo.current = promo.key;
    onPromoUsed?.();
    const label = promoDraftLabel(promo.name);
    const existing = pricing.prices.find((row) => priceNameKey(row.label) === priceNameKey(label));
    if (!catalog?.settingsEditable) setNote(`Entra con tu cuenta para preparar ${label}.`);
    else if (existing) edit({ ...existing, isPromo: true });
    else if (full) setNote(`Ya tienes ${MAX_PRICES} precios. Quita uno para preparar ${label}.`);
    else add(label, true);
  }, [promo, pricing, saving, api.phase]);

  /** Guarda la lista entera; los precios que cambiaron mientras tanto en otro teléfono no se pisan. */
  async function write(next: WorkshopPricing, from: WorkshopPricing): Promise<boolean> {
    if (writing.current) return false;
    writing.current = true;
    setSaving(true);
    api.setMessage('');
    try {
      return await latest.current.change(async (deps) => { await saveFactors(deps, next, {}, from); return true; }) === true;
    } finally {
      writing.current = false;
      setSaving(false);
    }
  }

  async function saveSheet() {
    if (!editing || !pricing || editProblem(pricing, editing)) return;
    const next = withEdited(pricing, editing);
    if (review) setReview({ ...review, pricing: next, changed: true });
    else if (!await write(next, editing.seen)) return;
    setOpen(false);
  }

  async function remove() {
    if (!editing || !pricing || editing.isNew) return;
    const index = pricing.prices.findIndex(({ id }) => id === editing.price.id);
    const price = pricing.prices[index];
    if (!price || price.isBase) return;
    const next = compilePriceDraft({ pricing: { ...pricing, prices: pricing.prices.filter(({ id }) => id !== price.id) }, newIds: [] });
    if (review) setReview({ ...review, pricing: next, changed: true });
    else if (!await write(next, editing.seen)) return;
    setOpen(false);
    const name = shownPriceName(price);
    toast.show({ text: name.length <= 30 ? `Quitaste «${name}».` : 'Quitaste ese precio.', onUndo: () => void bringBack(price, index) });
  }

  async function bringBack(price: WorkshopPrice, index: number) {
    const back = (from: WorkshopPricing) => compilePriceDraft({ pricing: { ...from, prices: withPriceBack(from.prices, { price, index }).prices }, newIds: [] });
    if (review) { setReview((current) => current && { ...current, pricing: back(current.pricing), changed: true }); return; }
    const now = latest.current.catalog;
    if (!now || now.pricing.prices.length >= MAX_PRICES || now.pricing.prices.some(({ id }) => id === price.id)) return;
    await write(back(now.pricing), now.storedPricing ?? now.pricing);
  }

  async function saveReview() {
    if (!review || !pricingSaveState(review.pricing, true).valid) return;
    if (!await write(compilePriceDraft({ pricing: review.pricing, newIds: [] }), review.seen)) return;
    if (review.conflictId) await api.dismissConflict(review.conflictId);
    if (review.failedId) await api.discardFailed(review.failedId);
    setReview(null);
    toast.show({ text: 'Guardé tus precios.' });
  }

  if (!catalog || !pricing || !seen) return <SettingsPage title="Precios" backLabel={backLabel} onBack={onBack}><SkeletonRows count={4} kind="fila" active /></SettingsPage>;

  const example = firstPricingExample(catalog, pricing.prices);
  const base = pricing.prices.find((row) => row.isBase);
  const saleOf = (multiplier: string) => (example && base ? calculatorAmounts(example.totals, base.multiplier, multiplier) : {}) ?? {};
  const gainText = (gain: number) => gain < 0 ? `pierdes ${pricingMoney(-gain)}` : `ganas ${pricingMoney(gain)}`;
  const problem = editing ? editProblem(pricing, editing) : null;
  const typed = editing && isMultiplier(readMultiplier(editing.multiplier)) ? saleOf(readMultiplier(editing.multiplier)) : {};
  const result = editing && !problem ? withEdited(pricing, editing).prices.find(({ id }) => id === editing.price.id) : undefined;
  const savedName = result && shownPriceName(result);
  // Un nombre como «85 %» dice su porcentaje: se ofrece el número que le toca.
  const percent = editing?.isNew ? PERCENT_LABEL.exec(editing.name.trim())?.[1]?.replace(',', '.') : undefined;
  const suggested = percent && base ? factorFromPercent(base.multiplier, percent) : null;
  const reviewProblem = review ? pricingSaveState(review.pricing, true, shownPriceName) : null;
  const pending = review || !editable ? [] : [
    ...api.conflicts.flatMap((conflict) => {
      const proposal = proposedPricing(conflict, catalog.pricing);
      return proposal ? [{ key: conflict.opId, text: 'Tus precios cambiaron en otro teléfono al mismo tiempo.',
        start: (): Review => ({ pricing: proposal, seen, note: 'Esto es lo que habías cambiado aquí. Revísalo antes de guardarlo.', changed: false, conflictId: conflict.opId }) }] : [];
    }),
    ...api.failed.filter(({ op }) => changesPricing(op.entity, op.fields)).map((entry) => ({ key: entry.op.opId, text: 'Un cambio de precios no se guardó.',
      start: (): Review => ({ pricing: failedPricingDraft(entry, catalog.pricing), seen, note: failedChangeNotice(entry), changed: false, failedId: entry.op.opId }) })),
  ];

  return (
    <SettingsPage title="Precios" backLabel={backLabel} onBack={onBack} footer={review ? (
      <>
        <SystemButton label="Guardar estos precios" busy={saving} busyLabel="Guardando…" disabled={!reviewProblem?.valid} reason={reviewProblem?.notice ?? undefined} onPress={() => void saveReview()} />
        <SystemButton level="terciario" label="Dejar los de ahora" disabled={saving} onPress={() => { setReview(null); api.setMessage(''); }} />
      </>
    ) : catalog.settingsEditable ? (
      <SystemButton icon={Plus} label="Agregar precio" disabled={!editable || full} reason={full ? `Ya tienes ${MAX_PRICES} precios. Quita uno para agregar otro.` : undefined} onPress={() => add()} />
    ) : undefined}>
      {!catalog.settingsEditable ? <Notice text="Entra con tu cuenta para cambiar tus precios." action={{ label: 'Entrar', onPress: onOpenAccount }} /> : null}
      {api.message !== '' && !open ? <Notice tone="terracota" text={api.message} /> : null}
      {note !== '' ? <Notice text={note} /> : null}
      {review ? <Notice text={review.note} /> : null}
      {pending.map(({ key, text, start }) => <Notice key={key} text={text} action={{ label: 'Revisar', accessibilityLabel: `Revisar: ${text}`, onPress: () => { api.setMessage(''); setNote(''); setReview(start()); } }} />)}
      {example ? <Text style={[t.meta, { color: c.meta }]}>Ejemplo con «{example.model.name}», que te cuesta {pricingMoney(example.totals.costCents)}.</Text> : null}
      <View>
        {[...pricing.prices].sort(baseFirst).map((price) => {
          const { sale, gain } = saleOf(price.multiplier);
          return <ListRow key={price.id} testID={`precio-${price.id}`} title={shownPriceName(price)} value={sale === undefined ? undefined : pricingMoney(sale)}
            meta={[price.isPromo && 'Promoción', `Costo ×${price.multiplier}`, gain !== undefined && gainText(gain)].filter(Boolean).join(' · ')}
            onPress={editable ? () => edit(price) : undefined} />;
        })}
      </View>

      <SystemSheet open={open} title={editing?.isNew ? 'Precio nuevo' : 'Editar precio'} onClose={() => setOpen(false)} dismissible={!saving}
        footer={<>
          <SystemButton label={review ? 'Listo' : 'Guardar'} busy={saving} busyLabel="Guardando…" disabled={problem !== null} reason={problem?.text} onPress={() => void saveSheet()} />
          {editing && !editing.isNew && !editing.price.isBase ? <SystemButton level="terciario" destructive label="Quitar precio" disabled={saving} onPress={() => void remove()} /> : null}
        </>}>
        {editing ? (
          <View key={editing.key} style={styles.sheet}>
            {api.message !== '' ? <Notice tone="terracota" text={api.message} /> : null}
            <SystemField label="Nombre" value={editing.name} onChangeText={(name) => setEditing({ ...editing, name })} maxLength={SHORT_TEXT_MAX} autoFocus={editing.isNew && editing.name === ''}
              editable={!saving} hint={savedName && priceNameKey(savedName) !== priceNameKey(editing.name) ? `Se guardará como «${savedName}», que es lo que da ese número.` : undefined} />
            <View>
              <SystemField label="Costo multiplicado por" prefix="×" value={editing.multiplier} onChangeText={(multiplier) => setEditing({ ...editing, multiplier })}
                keyboardType="decimal-pad" inputMode="decimal" editable={!saving} />
              {suggested && suggested !== readMultiplier(editing.multiplier) ? (
                <SystemButton level="terciario" inline style={styles.textAction} label={`Usar ×${suggested}, el ${percent} % de tu precio completo`} onPress={() => setEditing({ ...editing, multiplier: suggested })} />
              ) : null}
            </View>
            {example && typed.sale !== undefined && typed.gain !== undefined ? (
              <Text accessibilityLiveRegion="polite" style={[t.body, { color: typed.gain < 0 ? c.terracota : c.ink }]}>
                «{example.model.name}» te cuesta {pricingMoney(example.totals.costCents)}. Lo vendes en {pricingMoney(typed.sale)} y {gainText(typed.gain)}.
              </Text>
            ) : null}
          </View>
        ) : null}
      </SystemSheet>
      <ConfirmSheet open={leaving} question="¿Salir sin guardar los precios?" consequence="Se pierde lo que cambiaste al revisarlos." confirmLabel="Salir sin guardar" onConfirm={onLeave} onCancel={onStay} />
    </SettingsPage>
  );
}

const styles = StyleSheet.create({ sheet: { gap: spacing.s16, paddingBottom: spacing.s16 }, textAction: { marginLeft: -spacing.s12 } });
