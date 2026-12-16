// Reglas de cotización (#416, 5.2): cuántos días vale una cotización y qué anticipo se pide. Nada se escribe hasta
// «Guardar»; salir con cambios pregunta.
import { useEffect, useRef, useState } from 'react';
import { parseCount } from '../catalog/format';
import { saveFactors } from '../catalog/repository';
import type { SessionApi } from '../shell/useSession';
import { SettingsPage } from './SettingsPage';
import { quoteRuleValues } from './settingsRows';
import { SystemButton } from './system/Button';
import { LeaveSheet } from './system/LeaveSheet';
import { Notice } from './system/Notice';
import { SystemField } from './system/TextField';
import { useToast } from './system/Toast';

export interface QuoteRulesScreenProps {
  api: SessionApi;
  backLabel: string;
  onBack: () => void;
  onOpenAccount: () => void;
  onDirtyChange: (dirty: boolean) => void;
  leaving: boolean;
  onStay: () => void;
  onLeave: () => void;
}

export function QuoteRulesScreen({ api, backLabel, onBack, onOpenAccount, onDirtyChange, leaving, onStay, onLeave }: QuoteRulesScreenProps) {
  const toast = useToast();
  const editable = api.catalog?.settingsEditable ?? false;
  const { validDays, depositPercent } = quoteRuleValues(api.quoteData);
  const [enteredDays, setEnteredDays] = useState<string | null>(null);
  const [enteredDeposit, setEnteredDeposit] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const writing = useRef(false);
  const days = parseCount(enteredDays ?? String(validDays), 60);
  const deposit = parseCount(enteredDeposit ?? String(depositPercent), 100, 0);
  const dirty = (enteredDays !== null && enteredDays !== String(validDays)) || (enteredDeposit !== null && enteredDeposit !== String(depositPercent));
  const blocked = days === null ? 'Escribe de 1 a 60 días.' : deposit === null ? 'Escribe un anticipo de 0 a 100.' : null;
  useEffect(() => { onDirtyChange(dirty); }, [dirty]);

  async function save() {
    if (days === null || deposit === null || writing.current) return;
    writing.current = true;
    setSaving(true);
    api.setMessage('');
    let ok = false;
    try {
      ok = await api.change(async (deps) => {
        await saveFactors(deps, undefined, {
          quoteValidDays: enteredDays === null ? undefined : days,
          depositPercent: enteredDeposit === null ? undefined : deposit,
        });
        return true;
      }) === true;
    } finally {
      writing.current = false;
      setSaving(false);
    }
    if (ok) { setEnteredDays(null); setEnteredDeposit(null); toast.show({ text: 'Guardé tus reglas.' }); }
    // Guardado desde la pregunta de salida, se va a donde iba; si falló, se queda a verlo.
    if (leaving) (ok ? onLeave : onStay)();
  }

  return (
    <SettingsPage title="Reglas de cotización" backLabel={backLabel} onBack={onBack}
      footer={editable ? <SystemButton label="Guardar" busy={saving} busyLabel="Guardando…" disabled={!dirty || blocked !== null} onPress={() => void save()} /> : undefined}>
      {!editable ? <Notice text="Entra con tu cuenta para cambiar estas reglas." action={{ label: 'Entrar', onPress: onOpenAccount }} /> : null}
      {api.message !== '' ? <Notice tone="terracota" text={api.message} /> : null}
      <SystemField label="Vigencia de una cotización" suffix="días" value={enteredDays ?? String(validDays)} onChangeText={setEnteredDays} keyboardType="number-pad" inputMode="numeric"
        readOnly={!editable} editable={!saving} error={days === null ? 'Escribe de 1 a 60 días.' : null} hint="Después de esos días, la cotización se marca como vencida." />
      <SystemField label="Anticipo para apartar" suffix="%" value={enteredDeposit ?? String(depositPercent)} onChangeText={setEnteredDeposit} keyboardType="number-pad" inputMode="numeric"
        readOnly={!editable} editable={!saving} error={deposit === null ? 'Escribe de 0 a 100.' : null} hint="Se sugiere en cada pedido; ahí se puede cambiar." />
      <LeaveSheet open={leaving} consequence="Cambiaste tus reglas y no las has guardado." blocked={blocked} busy={saving} onSave={() => void save()} onDiscard={onLeave} onStay={onStay} />
    </SettingsPage>
  );
}
