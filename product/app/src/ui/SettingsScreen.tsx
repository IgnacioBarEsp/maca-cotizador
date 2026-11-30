// The reference prices (D-012) named as MACA names them: al 100 %, al 80 %, al 75 %.
import { useState } from 'react';
import { View } from 'react-native';
import { DEFAULT_PRICING_MODE, percentOfFactor, type WorkshopPrice } from '../../../shared/src/domain/workshop-pricing';
import type { SessionApi } from '../shell/useSession';
import { parseMultiplier } from '../catalog/format';
import { saveFactors } from '../catalog/repository';
import { BackBar, Body, Button, Card, Field, Notice, Row, Screen, Title, Toggle, useBack } from './kit';
import { referenceName } from './labels';
import { color } from './theme';

const MAX_FACTORS = 10;
let counter = 0;

export function SettingsScreen({ api, onDone }: { api: SessionApi; onDone: () => void }) {
  const saved = api.catalog?.pricing.prices ?? [];
  const editable = api.catalog?.settingsEditable ?? false;
  const [editedFactors, setEditedFactors] = useState<WorkshopPrice[] | null>(null);
  const factors = editedFactors ?? saved;
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  useBack(onDone, api.phase === 'lista');

  const setFactors = (edit: (current: WorkshopPrice[]) => WorkshopPrice[]) => setEditedFactors((current) => edit(current ?? saved));
  const update = (id: string, patch: Partial<WorkshopPrice>) => setFactors((current) => current.map((factor) => (factor.id === id ? { ...factor, ...patch } : factor)));
  const valid = factors.length > 0 && factors.every((factor) => factor.label.trim() !== '' && parseMultiplier(factor.multiplier) !== null) && factors.filter((factor) => factor.isBase).length === 1;

  const save = async () => {
    if (!valid) {
      setNotice('Revisa los nombres y los precios antes de guardar.');
      return;
    }
    setSaving(true);
    const ok = await api.change(async (deps) => {
      const prices = editedFactors ? {
        mode: api.catalog?.pricing.mode ?? DEFAULT_PRICING_MODE,
        prices: editedFactors.map((factor) => ({ ...factor, multiplier: parseMultiplier(factor.multiplier) ?? factor.multiplier })),
      } : undefined;
      await saveFactors(deps, prices);
      return true;
    });
    setSaving(false);
    if (ok) {
      setEditedFactors((current) => current === editedFactors ? null : current);
      setNotice('Listo. Guardé tus precios.');
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: color.cream }}>
    <BackBar label="Ajustes" onPress={onDone} />
    <Screen>
      <Title>Precios y descuentos</Title>
      <Body muted>Así se calcula el precio de cada ramo: lo que te cuesta × el número de cada precio. Los regalos y adicionales se suman a su precio.</Body>
      {!editable && <Notice tone="warn">Estos son los precios de tu hoja. Para cambiarlos, primero entra con tu cuenta en «Tu cuenta y este teléfono».</Notice>}
      {api.message !== '' && <Notice tone="error">{api.message}</Notice>}
      {notice !== '' && <Notice>{notice}</Notice>}
      {factors.map((factor, index) => (
        <Card key={factor.id}>
          {editable ? (
            <>
              <Field label={`Nombre del precio ${index + 1}`} value={factor.label} onChangeText={(label) => update(factor.id, { label })} error={factor.label.trim() === '' ? 'Escribe el nombre.' : null} />
              <Field label="Tu costo ×" value={factor.multiplier} onChangeText={(multiplier) => update(factor.id, { multiplier })} keyboardType="decimal-pad" error={parseMultiplier(factor.multiplier) === null ? 'Un número mayor que cero, como 2.6.' : null} />
              <Toggle label="Es el precio principal" value={factor.isBase} onChange={(isBase) => setFactors((current) => current.map((entry) => ({ ...entry, isBase: entry.id === factor.id ? isBase : isBase ? false : entry.isBase })))} hint="El que ves en grande en cada ramo; solo puede haber uno." />
              {factors.length > 1 && <Button compact variant="danger" label="Quitar este precio" onPress={() => setFactors((current) => current.filter((entry) => entry.id !== factor.id))} accessibilityLabel={`Quitar el precio ${factor.label || index + 1}`} />}
            </>
          ) : (
            <Body>
              Precio {referenceName(factor)}: tu costo ×{factor.multiplier}
              {factor.isBase ? ' · el principal' : ''}
            </Body>
          )}
        </Card>
      ))}
      {editable && (
        <Row>
          {factors.length < MAX_FACTORS && <Button variant="secondary" label="Agregar otro precio" onPress={() => setFactors((current) => {
            const base = parseMultiplier(current.find((price) => price.isBase)?.multiplier ?? '') ?? '1';
            return [...current, { id: `f${Date.now().toString(36)}${counter++}`, label: '', multiplier: '1', isBase: false, percent: percentOfFactor(base, '1'), isPromo: false }];
          })} />}
          <Button label={saving ? 'Guardando…' : 'Guardar precios'} onPress={() => void save()} disabled={saving} />
          <Button variant="secondary" label="Descartar cambios" onPress={() => { setEditedFactors(null); setNotice(''); }} />
        </Row>
      )}
    </Screen>
    </View>
  );
}
