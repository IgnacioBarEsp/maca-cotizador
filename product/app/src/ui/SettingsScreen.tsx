// Settings: the reference factors (D-012). The other seeded rules are edited with their own changes.
import { useEffect, useState } from 'react';
import type { Factor } from '../../../shared/src/domain/pricing';
import type { SessionApi } from '../shell/useSession';
import { parseMultiplier } from '../catalog/format';
import { saveFactors } from '../catalog/repository';
import { Body, Button, Card, Field, Notice, Row, Screen, Title, Toggle } from './kit';

const MAX_FACTORS = 10;
let counter = 0;

export function SettingsScreen({ api }: { api: SessionApi }) {
  const saved = api.catalog?.factors ?? [];
  const editable = api.catalog?.settingsEditable ?? false;
  const [factors, setFactors] = useState<Factor[]>(saved);
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const savedText = JSON.stringify(saved);
  // A pull with new factors from the other device replaces the form while it has no local edits.
  const [base, setBase] = useState(savedText);
  useEffect(() => {
    if (savedText !== base && JSON.stringify(factors) === base) setFactors(saved);
    setBase(savedText);
  }, [savedText]);

  const update = (id: string, patch: Partial<Factor>) => setFactors((current) => current.map((factor) => (factor.id === id ? { ...factor, ...patch } : factor)));
  const valid = factors.length > 0 && factors.every((factor) => factor.label.trim() !== '' && parseMultiplier(factor.multiplier) !== null) && factors.filter((factor) => factor.isBase).length === 1;

  const save = async () => {
    if (!valid) {
      setNotice('Revisa los factores: cada uno necesita nombre y multiplicador, y uno debe ser el base.');
      return;
    }
    setSaving(true);
    const ok = await api.change((deps) => saveFactors(deps, factors.map((factor) => ({ ...factor, multiplier: parseMultiplier(factor.multiplier) ?? factor.multiplier }))).then(() => true));
    setSaving(false);
    if (ok) setNotice('Se guardaron los factores. Los costos y referencias de los modelos ya los usan.');
  };

  return (
    <Screen>
      <Title>Ajustes</Title>
      <Body muted>Los factores calculan los precios de referencia: costo de los materiales con factor × multiplicador + adicionales sin factor.</Body>
      {!editable && <Notice tone="warn">Estos son los factores iniciales. Vincula el dispositivo para editarlos: se guardan en el servidor y los ve la otra cuenta.</Notice>}
      {api.message !== '' && <Notice tone="error">{api.message}</Notice>}
      {notice !== '' && <Notice>{notice}</Notice>}
      {factors.map((factor, index) => (
        <Card key={factor.id}>
          {editable ? (
            <>
              <Field label={`Nombre del factor ${index + 1}`} value={factor.label} onChangeText={(label) => update(factor.id, { label })} error={factor.label.trim() === '' ? 'Escribe el nombre.' : null} />
              <Field label="Multiplicador" value={factor.multiplier} onChangeText={(multiplier) => update(factor.id, { multiplier })} keyboardType="decimal-pad" error={parseMultiplier(factor.multiplier) === null ? 'Un número mayor que cero, con hasta 4 decimales.' : null} />
              <Toggle label="Factor base" value={factor.isBase} onChange={(isBase) => setFactors((current) => current.map((entry) => ({ ...entry, isBase: entry.id === factor.id ? isBase : isBase ? false : entry.isBase })))} hint="El base es el precio de referencia principal; solo puede haber uno." />
              {factors.length > 1 && <Button compact variant="danger" label="Quitar factor" onPress={() => setFactors((current) => current.filter((entry) => entry.id !== factor.id))} accessibilityLabel={`Quitar el factor ${factor.label || index + 1}`} />}
            </>
          ) : (
            <Body>
              {factor.label}: ×{factor.multiplier}
              {factor.isBase ? ' (base)' : ''}
            </Body>
          )}
        </Card>
      ))}
      {editable && (
        <Row>
          {factors.length < MAX_FACTORS && <Button variant="secondary" label="Agregar factor" onPress={() => setFactors((current) => [...current, { id: `f${Date.now().toString(36)}${counter++}`, label: '', multiplier: '1', isBase: false }])} />}
          <Button label={saving ? 'Guardando…' : 'Guardar factores'} onPress={() => void save()} disabled={saving} />
          <Button variant="secondary" label="Descartar cambios" onPress={() => { setFactors(saved); setNotice(''); }} />
        </Row>
      )}
    </Screen>
  );
}
