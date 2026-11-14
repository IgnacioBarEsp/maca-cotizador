// Materials and add-ons: list, search by name or synonym, create, edit, deactivate and delete when unused
// (CA-CAT-01, CA-CAT-02, CA-CAT-06).
import { useMemo, useState } from 'react';
import { MATERIAL_KINDS, RECIPE_UNITS } from '../../../shared/src/domain/dictionary';
import { searchMaterials } from '../../../shared/src/domain/catalog';
import { Rational } from '../../../shared/src/domain/rational';
import type { SessionApi } from '../shell/useSession';
import { formatMoney, moneyInput, parseCount, parseMoney } from '../catalog/format';
import { materialInputOf, removeMaterial, saveMaterial, setActive, type MaterialInput, type MaterialRecord } from '../catalog/repository';
import { ImportScreen } from './ImportScreen';
import { Body, Button, Card, Chips, Empty, Field, ListItem, Notice, Row, Screen, Title, Toggle, useBack } from './kit';

type Kind = (typeof MATERIAL_KINDS)[number];
type Unit = (typeof RECIPE_UNITS)[number];

export const KIND_NAMES: Record<Kind, string> = { flor: 'Flor', surtido: 'Surtido', follaje: 'Follaje', insumo: 'Insumo', adicional: 'Adicional' };

export function unitPriceCents(material: Pick<MaterialRecord, 'packagePriceCents' | 'unitsPerPackage'>): number {
  return Number(Rational.of(material.packagePriceCents, Math.max(1, material.unitsPerPackage)).roundHalfUp());
}

export function describeMaterial(material: MaterialRecord): string {
  const unit = material.unitsPerPackage === 1
    ? `${formatMoney(material.packagePriceCents)} por ${material.recipeUnit}`
    : `${formatMoney(material.packagePriceCents)} el paquete de ${material.unitsPerPackage} · ${formatMoney(unitPriceCents(material))} por ${material.recipeUnit}`;
  return `${KIND_NAMES[material.kind as Kind] ?? material.kind} · ${unit}${material.applyFactor ? '' : ' · sin factor'}`;
}

export function MaterialsScreen({ api }: { api: SessionApi }) {
  // The edit view keeps the record as it was when opened: a delete or a sync meanwhile never turns it into another one.
  const [editing, setEditing] = useState<null | 'nuevo' | 'importar' | MaterialRecord>(null);
  const [query, setQuery] = useState('');
  const [showInactive, setShowInactive] = useState(false);
  const [notice, setNotice] = useState('');
  const materials = useMemo(() => api.catalog?.materials ?? [], [api.catalog]);
  const visible = useMemo(() => searchMaterials(materials.filter((material) => showInactive || material.active), query), [materials, showInactive, query]);

  const finish = (text: string) => {
    setNotice(text);
    setEditing(null);
  };

  if (editing === 'importar') return <ImportScreen api={api} onDone={finish} />;

  if (editing !== null) {
    return <MaterialForm api={api} material={editing === 'nuevo' ? null : editing} onDone={finish} />;
  }

  return (
    <Screen>
      <Title>Materiales y adicionales</Title>
      {notice !== '' && <Notice tone={notice.startsWith('Aviso') ? 'warn' : 'info'}>{notice}</Notice>}
      <Row>
        <Button label="Nuevo material" onPress={() => { setNotice(''); setEditing('nuevo'); }} />
        <Button label="Importar lista" variant="secondary" onPress={() => { setNotice(''); setEditing('importar'); }} />
      </Row>
      <Field label="Buscar" value={query} onChangeText={setQuery} placeholder="Nombre o sinónimo" autoCapitalize="none" />
      <Toggle label="Mostrar inactivos" value={showInactive} onChange={setShowInactive} />
      {materials.length === 0 ? (
        <Empty title="Aún no hay materiales">
          <Body muted>Agrega flores, follajes, insumos y adicionales con su precio por paquete.</Body>
        </Empty>
      ) : visible.length === 0 ? (
        <Empty title="Sin resultados">
          <Body muted>Ningún material coincide con “{query}”.</Body>
        </Empty>
      ) : (
        visible.map((material) => (
          <ListItem
            key={material.id}
            title={material.name}
            detail={describeMaterial(material)}
            badge={material.active ? undefined : 'inactivo'}
            onPress={() => { setNotice(''); setEditing(material); }}
          />
        ))
      )}
    </Screen>
  );
}

function MaterialForm({ api, material, onDone }: { api: SessionApi; material: MaterialRecord | null; onDone: (notice: string) => void }) {
  const [name, setName] = useState(material?.name ?? '');
  const [kind, setKind] = useState<Kind>((material?.kind as Kind) ?? 'flor');
  const [unit, setUnit] = useState<Unit>((material?.recipeUnit as Unit) ?? 'tallo');
  const [price, setPrice] = useState(moneyInput(material?.packagePriceCents));
  const [units, setUnits] = useState(String(material?.unitsPerPackage ?? 1));
  const [season, setSeason] = useState(moneyInput(material?.seasonPriceCents));
  const [applyFactor, setApplyFactor] = useState(material?.applyFactor ?? true);
  const initialSynonyms = (material?.synonyms ?? []).join(', ');
  const [synonyms, setSynonyms] = useState(initialSynonyms);
  const [notes, setNotes] = useState(material?.notes ?? '');
  const [active, setActiveState] = useState(material?.active ?? true);
  const [problem, setProblem] = useState('');
  const [inUse, setInUse] = useState<string[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [base] = useState(() => (material ? materialInputOf(material) : undefined));
  useBack(() => onDone(''), api.phase === 'lista');

  const priceCents = parseMoney(price);
  const unitsCount = parseCount(units);
  const seasonCents = season.trim() === '' ? null : parseMoney(season);
  const errors = {
    name: name.trim() === '' ? 'Escribe el nombre.' : null,
    price: priceCents === null ? 'Escribe el precio del paquete en pesos, por ejemplo 250 o 250.50.' : null,
    units: unitsCount === null ? 'Escribe un número entero de 1 o más.' : null,
    season: season.trim() !== '' && seasonCents === null ? 'Escribe un precio en pesos o déjalo vacío.' : null,
  };
  const valid = !errors.name && !errors.price && !errors.units && !errors.season;
  // A new form starts clean: a field shows its error once it has text or after a save attempt.
  const [attempted, setAttempted] = useState(false);
  const shown = (error: string | null, value: string) => (attempted || value.trim() !== '' ? error : null);

  const save = async () => {
    if (!valid || priceCents === null || unitsCount === null) {
      setAttempted(true);
      setProblem('Revisa los campos marcados.');
      return;
    }
    setSaving(true);
    const input: MaterialInput = {
      name,
      kind,
      recipeUnit: unit,
      packagePriceCents: priceCents,
      unitsPerPackage: unitsCount,
      seasonPriceCents: seasonCents,
      applyFactor,
      // Untouched text keeps the stored list as is, so an edit of another field never rewrites the synonyms (review N3).
      synonyms: synonyms === initialSynonyms && material ? material.synonyms : synonyms.split(','),
      notes,
      active,
    };
    const result = await api.change((deps) => saveMaterial(deps, material?.id ?? null, input, base));
    setSaving(false);
    if (!result) return;
    onDone(result.duplicates.length > 0
      ? `Aviso: ya hay un material activo llamado “${result.duplicates.join('”, “')}”. Se guardaron los dos; revisa si es el mismo.`
      : `Se guardó “${name.trim()}”.`);
  };

  const remove = async () => {
    if (!material) return;
    const result = await api.change((deps) => removeMaterial(deps, material.id));
    if (!result) return;
    if (result.status === 'in_use') setInUse(result.models);
    else onDone(`Se borró “${material.name}”.`);
  };

  const deactivate = async () => {
    if (!material) return;
    const ok = await api.change((deps) => setActive(deps, 'material', material.id, false).then(() => true));
    if (ok) onDone(`“${material.name}” quedó inactivo: ya no aparece al armar recetas, pero los modelos que lo usan siguen igual.`);
  };

  return (
    <Screen>
      <Title>{material ? 'Editar material' : 'Nuevo material'}</Title>
      {api.message !== '' && <Notice tone="error">{api.message}</Notice>}
      {problem !== '' && <Notice tone="error">{problem}</Notice>}
      <Field label="Nombre" value={name} onChangeText={setName} error={shown(errors.name, name)} autoCapitalize="sentences" />
      <Chips label="Tipo" options={MATERIAL_KINDS} value={kind} onChange={(value) => { setKind(value); if (value === 'adicional' && !material) setApplyFactor(false); }} names={KIND_NAMES} />
      <Chips label="Unidad de receta" options={RECIPE_UNITS} value={unit} onChange={setUnit} />
      <Field label="Precio del paquete (pesos)" value={price} onChangeText={setPrice} error={shown(errors.price, price)} keyboardType="decimal-pad" placeholder="250.00" />
      <Field label="Unidades por paquete" value={units} onChangeText={setUnits} error={shown(errors.units, units)} keyboardType="number-pad" hint="1 si se compra por pieza." />
      {priceCents !== null && unitsCount !== null && unitsCount > 1 && (
        <Body muted>Precio por {unit}: {formatMoney(unitPriceCents({ packagePriceCents: priceCents, unitsPerPackage: unitsCount }))} (el cálculo usa la fracción exacta).</Body>
      )}
      <Field label="Precio de temporada (opcional)" value={season} onChangeText={setSeason} error={shown(errors.season, season)} keyboardType="decimal-pad" hint="Para fechas como el 14 de febrero o el 10 de mayo." />
      <Toggle label="Se multiplica por el factor" value={applyFactor} onChange={setApplyFactor} hint="Apágalo para adicionales que se cobran a su precio, como una tarjeta o un peluche." />
      <Field label="Sinónimos (separados por coma)" value={synonyms} onChangeText={setSynonyms} autoCapitalize="none" hint="Ayudan a encontrarlo con otros nombres." />
      <Field label="Nota (opcional)" value={notes} onChangeText={setNotes} multiline />
      {material && <Toggle label="Activo" value={active} onChange={setActiveState} hint="Un material inactivo no aparece al armar recetas nuevas." />}
      {inUse && (
        <Card>
          <Notice tone="warn">No se puede borrar: lo usan {inUse.length === 1 ? 'el modelo' : 'los modelos'} {inUse.join(', ')}. Puedes desactivarlo.</Notice>
          <Button label="Desactivar" onPress={() => void deactivate()} />
        </Card>
      )}
      <Row>
        <Button label={saving ? 'Guardando…' : 'Guardar'} onPress={() => void save()} disabled={saving} />
        <Button label="Cancelar" variant="secondary" onPress={() => onDone('')} />
        {material && !inUse && !confirmDelete && <Button label="Borrar" variant="danger" onPress={() => setConfirmDelete(true)} accessibilityLabel={`Borrar ${material.name}`} />}
      </Row>
      {material && confirmDelete && !inUse && (
        <Card>
          <Body>¿Borrar “{material.name}”? Se borra en los dos dispositivos.</Body>
          <Row>
            <Button label="Sí, borrar" variant="danger" onPress={() => void remove()} />
            <Button label="No" variant="secondary" onPress={() => setConfirmDelete(false)} />
          </Row>
        </Card>
      )}
    </Screen>
  );
}
