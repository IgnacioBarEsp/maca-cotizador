import { useRef, useState } from 'react';
import { View } from 'react-native';
import { parseCount } from '../catalog/format';
import { saveFactors } from '../catalog/repository';
import type { SessionApi } from '../shell/useSession';
import { BackBar, Body, Button, Field, Notice, Screen, Title, useBack } from './kit';
import { BowRule } from './OrderKit';
import { quoteRuleValues } from './settingsRows';
import { color } from './theme';

export function QuoteRulesScreen({ api, onDone }: { api: SessionApi; onDone: () => void }) {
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
  useBack(back, api.phase === 'lista');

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
      </Screen>
    </View>
  );
}
