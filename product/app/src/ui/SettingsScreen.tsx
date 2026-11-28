// «Mis precios»: the reference prices (D-012) named as MACA names them: al 100 %, al 80 %, al 75 %.
import { useState } from 'react';
import { View } from 'react-native';
import type { Factor } from '../../../shared/src/domain/pricing';
import type { SessionApi } from '../shell/useSession';
import { parseCount, parseMultiplier } from '../catalog/format';
import { saveFactors } from '../catalog/repository';
import { DEFAULT_QUOTE_VALID_DAYS } from '../../../shared/src/domain/quote';
import { SEED_SETTINGS } from '../../../shared/src/domain/seed';
import { BackBar, Body, Button, Card, Field, Notice, Row, Screen, Title, Toggle, useBack } from './kit';
import { referenceName } from './labels';
import { color } from './theme';

const MAX_FACTORS = 10;
let counter = 0;

export function SettingsScreen({ api, onDone }: { api: SessionApi; onDone: () => void }) {
  const saved = api.catalog?.factors ?? [];
  const editable = api.catalog?.settingsEditable ?? false;
  const [editedFactors, setEditedFactors] = useState<Factor[] | null>(null);
  const factors = editedFactors ?? saved;
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const savedDays = String(api.quoteData?.validDays ?? DEFAULT_QUOTE_VALID_DAYS);
  const [enteredDays, setEnteredDays] = useState<string | null>(null);
  const savedDeposit = String(api.quoteData?.depositPercent ?? SEED_SETTINGS.depositPercent);
  const [enteredDeposit, setEnteredDeposit] = useState<string | null>(null);
  const visibleDays = enteredDays ?? savedDays;
  const visibleDeposit = enteredDeposit ?? savedDeposit;
  const days = parseCount(visibleDays, 60);
  const deposit = parseCount(visibleDeposit, 100, 0);
  useBack(onDone, api.phase === 'lista');

  const setFactors = (edit: (current: Factor[]) => Factor[]) => setEditedFactors((current) => edit(current ?? saved));
  const update = (id: string, patch: Partial<Factor>) => setFactors((current) => current.map((factor) => (factor.id === id ? { ...factor, ...patch } : factor)));
  const valid = factors.length > 0 && factors.every((factor) => factor.label.trim() !== '' && parseMultiplier(factor.multiplier) !== null) && factors.filter((factor) => factor.isBase).length === 1;

  const save = async () => {
    if (!valid || days === null || deposit === null) {
      setNotice('Revisa los nombres, los precios, el anticipo y los días de vigencia antes de guardar.');
      return;
    }
    setSaving(true);
    const ok = await api.change(async (deps) => {
      const prices = editedFactors?.map((factor) => ({ ...factor, multiplier: parseMultiplier(factor.multiplier) ?? factor.multiplier }));
      await saveFactors(deps, prices, {
        quoteValidDays: enteredDays === null ? undefined : days,
        depositPercent: enteredDeposit === null ? undefined : deposit,
      });
      return true;
    });
    setSaving(false);
    if (ok) {
      setEditedFactors((current) => current === editedFactors ? null : current);
      setEnteredDays((current) => current === enteredDays ? null : current);
      setEnteredDeposit((current) => current === enteredDeposit ? null : current);
      setNotice('Listo. Guardé tus precios, el anticipo y la vigencia de tus cotizaciones.');
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: color.cream }}>
    <BackBar label="Más" onPress={onDone} />
    <Screen>
      <Title>Mis precios</Title>
      <Body muted>Así se calcula el precio de cada ramo: lo que te cuesta × el número de cada precio. Los regalos y adicionales se suman a su precio.</Body>
      {!editable && <Notice tone="warn">Estos son los precios de tu hoja. Para cambiarlos, primero entra con tu cuenta en «Este teléfono y tu cuenta»; así los ve también tu socia.</Notice>}
      {api.message !== '' && <Notice tone="error">{api.message}</Notice>}
      {notice !== '' && <Notice>{notice}</Notice>}
      <Card>
        {editable ? (
          <>
            <Field label="Días de vigencia" value={visibleDays} onChangeText={setEnteredDays} inputMode="numeric" enterKeyHint="next" error={days === null ? 'Escribe de 1 a 60 días.' : null} />
            <Field label="Anticipo para reservar (%)" value={visibleDeposit} onChangeText={setEnteredDeposit} inputMode="numeric" enterKeyHint="done" error={deposit === null ? 'Escribe de 0 a 100.' : null} />
          </>
        ) : (
          <>
            <Body>Tus cotizaciones valen por {savedDays} días.</Body>
            <Body>Anticipo para reservar: {savedDeposit} %.</Body>
          </>
        )}
      </Card>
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
          {factors.length < MAX_FACTORS && <Button variant="secondary" label="Agregar otro precio" onPress={() => setFactors((current) => [...current, { id: `f${Date.now().toString(36)}${counter++}`, label: '', multiplier: '1', isBase: false }])} />}
          <Button label={saving ? 'Guardando…' : 'Guardar mis precios'} onPress={() => void save()} disabled={saving} />
          <Button variant="secondary" label="Descartar cambios" onPress={() => { setEditedFactors(null); setEnteredDays(null); setEnteredDeposit(null); setNotice(''); }} />
        </Row>
      )}
    </Screen>
    </View>
  );
}
