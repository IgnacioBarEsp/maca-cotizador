// Models: recipe lines with material, measure, quantity, alternatives and note; variants that multiply every
// quantity; and the current cost with the reference prices of each factor (CA-CAT-03, CA-CAT-04, CA-CAT-05).
import { useMemo, useState } from 'react';
import { LIST_MAX_ITEMS } from '../../../shared/src/domain/dictionary';
import { searchMaterials, type RecipeLine, type Variant } from '../../../shared/src/domain/catalog';
import type { Factor } from '../../../shared/src/domain/pricing';
import type { SessionApi } from '../shell/useSession';
import { formatMoney, parseMultiplier, parseQuantity } from '../catalog/format';
import { modelCost, modelInputOf, removeModel, saveModel, setActive, type MaterialRecord, type ModelRecord } from '../catalog/repository';
import { describeMaterial } from './MaterialsScreen';
import { Body, Button, Card, Chips, Empty, Field, Heading, ListItem, Notice, Row, Screen, Title, Toggle, useBack } from './kit';

const MEASURE_NAMES = { unidad: 'Unidades', paquete: 'Paquetes' } as const;
const MAX_ALTERNATIVES = 10;
const MAX_VARIANTS = 10;

function costSummary(model: ModelRecord, materials: MaterialRecord[], factors: Factor[]): string {
  const result = modelCost(model, materials, factors);
  if (!result.ok) return 'Falta un material de la receta';
  const base = result.totals.references.find((reference) => factors.find((factor) => factor.id === reference.factorId)?.isBase);
  return `Costo ${formatMoney(result.totals.costCents)}${base ? ` · ${base.label} ${formatMoney(base.priceCents)}` : ''}`;
}

export function ModelsScreen({ api }: { api: SessionApi }) {
  // The edit view keeps the model as it was when opened: a delete or a sync meanwhile never turns it into another one.
  const [editing, setEditing] = useState<null | 'nuevo' | ModelRecord>(null);
  const [query, setQuery] = useState('');
  const [showInactive, setShowInactive] = useState(false);
  const [notice, setNotice] = useState('');
  const catalog = api.catalog;
  const models = useMemo(() => catalog?.models ?? [], [catalog]);
  const visible = useMemo(() => searchMaterials(models.map((model) => ({ ...model, synonyms: [] })).filter((model) => showInactive || model.active), query), [models, showInactive, query]);
  if (!catalog) return null;

  if (editing !== null) {
    return <ModelForm api={api} model={editing === 'nuevo' ? null : editing} onDone={(text) => { setNotice(text); setEditing(null); }} />;
  }

  const activeMaterials = catalog.materials.filter((material) => material.active).length;
  return (
    <Screen>
      <Title>Modelos</Title>
      {notice !== '' && <Notice tone={notice.startsWith('Aviso') ? 'warn' : 'info'}>{notice}</Notice>}
      {activeMaterials === 0 ? (
        <Notice tone="warn">Primero agrega materiales: una receta se arma con materiales del catálogo.</Notice>
      ) : (
        <Button label="Nuevo modelo" onPress={() => { setNotice(''); setEditing('nuevo'); }} />
      )}
      <Field label="Buscar" value={query} onChangeText={setQuery} placeholder="Nombre del modelo" autoCapitalize="none" />
      <Toggle label="Mostrar inactivos" value={showInactive} onChange={setShowInactive} />
      {models.length === 0 ? (
        <Empty title="Aún no hay modelos">
          <Body muted>Un modelo guarda la receta de un arreglo; su costo se calcula con los precios del catálogo.</Body>
        </Empty>
      ) : visible.length === 0 ? (
        <Empty title="Sin resultados">
          <Body muted>Ningún modelo coincide con “{query}”.</Body>
        </Empty>
      ) : (
        visible.map((entry) => {
          const model = models.find((candidate) => candidate.id === entry.id);
          if (!model) return null;
          return (
            <ListItem
              key={model.id}
              title={model.name}
              detail={`${model.recipe.length} ${model.recipe.length === 1 ? 'línea' : 'líneas'} · ${costSummary(model, catalog.materials, catalog.factors)}`}
              badge={model.active ? undefined : 'inactivo'}
              onPress={() => { setNotice(''); setEditing(model); }}
            />
          );
        })
      )}
    </Screen>
  );
}

interface LineDraft {
  key: string;
  materialId: string;
  measure: 'unidad' | 'paquete';
  qty: string;
  alternatives: string[];
  note: string;
}

interface VariantDraft {
  id: string;
  label: string;
  multiplier: string;
}

let draftCounter = 0;
const draftKey = () => `l${Date.now().toString(36)}${(draftCounter++).toString(36)}`;

function ModelForm({ api, model, onDone }: { api: SessionApi; model: ModelRecord | null; onDone: (notice: string) => void }) {
  const catalog = api.catalog;
  const [name, setName] = useState(model?.name ?? '');
  const [description, setDescription] = useState(model?.description ?? '');
  const [active, setActiveState] = useState(model?.active ?? true);
  const [lines, setLines] = useState<LineDraft[]>(() =>
    (model?.recipe ?? []).map((line) => ({ key: draftKey(), materialId: line.materialId, measure: line.measure, qty: line.qty, alternatives: [...line.alternatives], note: line.note ?? '' })));
  const [variants, setVariants] = useState<VariantDraft[]>(() => (model?.variants ?? []).map((variant) => ({ ...variant })));
  const [picking, setPicking] = useState<{ mode: 'line' } | { mode: 'alternative'; key: string } | { mode: 'replace'; key: string } | null>(null);
  const [variantShown, setVariantShown] = useState<string>('base');
  const [problem, setProblem] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [base] = useState(() => (model ? modelInputOf(model) : undefined));
  useBack(() => (picking ? setPicking(null) : onDone('')), api.phase === 'lista');

  const materials = catalog?.materials ?? [];
  const byId = useMemo(() => new Map(materials.map((material) => [material.id, material])), [materials]);
  const factors = catalog?.factors ?? [];

  const parsedLines = lines.map((line) => ({ line, qty: parseQuantity(line.qty) }));
  const parsedVariants = variants.map((variant) => ({ variant, multiplier: parseMultiplier(variant.multiplier) }));
  const linesValid = lines.length > 0 && parsedLines.every((entry) => entry.qty !== null);
  const variantsValid = parsedVariants.every((entry) => entry.multiplier !== null && entry.variant.label.trim() !== '');
  const recipe: RecipeLine[] = parsedLines.map(({ line, qty }) => ({ materialId: line.materialId, measure: line.measure, qty: qty ?? '0', alternatives: line.alternatives, note: line.note }));
  const variantList: Variant[] = parsedVariants.map(({ variant, multiplier }) => ({ id: variant.id, label: variant.label, multiplier: multiplier ?? '0' }));

  const preview = linesValid && variantsValid
    ? modelCost({ id: model?.id ?? 'nuevo', name, recipe, variants: variantList, active }, materials, factors, variantShown === 'base' ? null : variantShown)
    : null;

  const updateLine = (key: string, patch: Partial<LineDraft>) => setLines((current) => current.map((line) => (line.key === key ? { ...line, ...patch } : line)));

  if (!catalog) return null;

  if (picking) {
    const exclude = picking.mode === 'alternative'
      ? new Set([lines.find((line) => line.key === picking.key)?.materialId ?? '', ...(lines.find((line) => line.key === picking.key)?.alternatives ?? [])])
      : new Set<string>();
    return (
      <MaterialPicker
        materials={materials.filter((material) => material.active && !exclude.has(material.id))}
        title={picking.mode === 'alternative' ? 'Elegir alternativa' : 'Elegir material'}
        onCancel={() => setPicking(null)}
        onPick={(material) => {
          if (picking.mode === 'line') setLines((current) => [...current, { key: draftKey(), materialId: material.id, measure: 'unidad', qty: '1', alternatives: [], note: '' }]);
          else if (picking.mode === 'replace') updateLine(picking.key, { materialId: material.id, alternatives: (lines.find((line) => line.key === picking.key)?.alternatives ?? []).filter((id) => id !== material.id) });
          else updateLine(picking.key, { alternatives: [...(lines.find((line) => line.key === picking.key)?.alternatives ?? []), material.id] });
          setPicking(null);
        }}
      />
    );
  }

  const save = async () => {
    if (name.trim() === '' || !linesValid || !variantsValid) {
      setProblem(name.trim() === '' ? 'Escribe el nombre del modelo.' : lines.length === 0 ? 'Agrega al menos una línea a la receta.' : 'Revisa las cantidades y las variantes marcadas.');
      return;
    }
    setSaving(true);
    const result = await api.change((deps) => saveModel(deps, model?.id ?? null, { name, description, recipe, variants: variantList, active }, base));
    setSaving(false);
    if (!result) return;
    onDone(result.duplicates.length > 0 ? `Aviso: ya hay un modelo activo llamado “${result.duplicates.join('”, “')}”. Se guardaron los dos.` : `Se guardó “${name.trim()}”.`);
  };

  const remove = async () => {
    if (!model) return;
    const ok = await api.change((deps) => removeModel(deps, model.id).then(() => true));
    if (ok) onDone(`Se borró “${model.name}”.`);
  };

  const deactivate = async () => {
    if (!model) return;
    const ok = await api.change((deps) => setActive(deps, 'model', model.id, !model.active).then(() => true));
    if (ok) onDone(model.active ? `“${model.name}” quedó inactivo.` : `“${model.name}” está activo otra vez.`);
  };

  return (
    <Screen>
      <Title>{model ? 'Editar modelo' : 'Nuevo modelo'}</Title>
      {api.message !== '' && <Notice tone="error">{api.message}</Notice>}
      {problem !== '' && <Notice tone="error">{problem}</Notice>}
      <Field label="Nombre" value={name} onChangeText={setName} error={name.trim() === '' && problem !== '' ? 'Escribe el nombre.' : null} autoCapitalize="sentences" />
      <Field label="Descripción (opcional)" value={description} onChangeText={setDescription} multiline />

      <Heading>Receta</Heading>
      {lines.length === 0 && <Body muted>La receta necesita al menos una línea.</Body>}
      {lines.map((line, index) => {
        const material = byId.get(line.materialId);
        const qtyOk = parseQuantity(line.qty) !== null;
        return (
          <Card key={line.key}>
            <Row>
              <Body>{index + 1}. {material ? material.name : 'Material que ya no existe'}</Body>
            </Row>
            {material ? <Body muted>{describeMaterial(material)}{material.active ? '' : ' · inactivo'}</Body> : <Notice tone="error">Elige otro material para esta línea.</Notice>}
            <Chips label="Medida" options={['unidad', 'paquete'] as const} value={line.measure} onChange={(measure) => updateLine(line.key, { measure })} names={MEASURE_NAMES} />
            <Field
              label={line.measure === 'paquete' ? 'Cantidad de paquetes' : `Cantidad (${material?.recipeUnit ?? 'unidades'})`}
              value={line.qty}
              onChangeText={(qty) => updateLine(line.key, { qty })}
              keyboardType="decimal-pad"
              error={qtyOk ? null : 'Una cantidad mayor que cero, con hasta 3 decimales.'}
              hint={line.measure === 'paquete' ? 'Por ejemplo 0.5 para medio paquete.' : undefined}
            />
            <Body muted>
              Alternativas: {line.alternatives.length === 0 ? 'ninguna' : line.alternatives.map((id) => byId.get(id)?.name ?? 'material que ya no existe').join(', ')}
            </Body>
            <Row>
              {line.alternatives.length < MAX_ALTERNATIVES && <Button compact variant="secondary" label="Agregar alternativa" onPress={() => setPicking({ mode: 'alternative', key: line.key })} accessibilityLabel={`Agregar alternativa a la línea ${index + 1}`} />}
              {line.alternatives.length > 0 && <Button compact variant="secondary" label="Quitar alternativas" onPress={() => updateLine(line.key, { alternatives: [] })} accessibilityLabel={`Quitar las alternativas de la línea ${index + 1}`} />}
            </Row>
            <Field label="Nota de la línea (opcional)" value={line.note} onChangeText={(note) => updateLine(line.key, { note })} hint="Por ejemplo, el color." />
            <Row>
              <Button compact variant="secondary" label="Cambiar material" onPress={() => setPicking({ mode: 'replace', key: line.key })} accessibilityLabel={`Cambiar el material de la línea ${index + 1}`} />
              <Button compact variant="danger" label="Quitar" onPress={() => setLines((current) => current.filter((entry) => entry.key !== line.key))} accessibilityLabel={`Quitar la línea ${index + 1}`} />
            </Row>
          </Card>
        );
      })}
      {lines.length < LIST_MAX_ITEMS ? <Button variant="secondary" label="Agregar línea" onPress={() => setPicking({ mode: 'line' })} /> : <Notice tone="warn">La receta llegó al máximo de {LIST_MAX_ITEMS} líneas.</Notice>}

      <Heading>Variantes</Heading>
      <Body muted>Una variante multiplica todas las cantidades; por ejemplo, Jumbo ×2.</Body>
      {variants.map((variant, index) => (
        <Card key={variant.id}>
          <Field label={`Nombre de la variante ${index + 1}`} value={variant.label} onChangeText={(label) => setVariants((current) => current.map((entry) => (entry.id === variant.id ? { ...entry, label } : entry)))} error={variant.label.trim() === '' ? 'Escribe el nombre.' : null} />
          <Field label="Multiplicador" value={variant.multiplier} onChangeText={(multiplier) => setVariants((current) => current.map((entry) => (entry.id === variant.id ? { ...entry, multiplier } : entry)))} keyboardType="decimal-pad" error={parseMultiplier(variant.multiplier) === null ? 'Un número mayor que cero, con hasta 4 decimales.' : null} />
          <Button compact variant="danger" label="Quitar variante" onPress={() => { setVariants((current) => current.filter((entry) => entry.id !== variant.id)); if (variantShown === variant.id) setVariantShown('base'); }} accessibilityLabel={`Quitar la variante ${index + 1}`} />
        </Card>
      ))}
      {variants.length < MAX_VARIANTS && <Button variant="secondary" label="Agregar variante" onPress={() => setVariants((current) => [...current, { id: `v${draftKey()}`, label: '', multiplier: '2' }])} />}

      <Heading>Costo con los precios de hoy</Heading>
      {variantList.length > 0 && variantsValid && (
        <Chips label="Ver" options={['base', ...variantList.map((variant) => variant.id)]} value={variantShown} onChange={setVariantShown} names={Object.fromEntries([['base', 'Base'], ...variantList.map((variant) => [variant.id, variant.label || 'Sin nombre'])])} />
      )}
      {preview === null ? (
        <Body muted>Completa la receta para ver el costo.</Body>
      ) : !preview.ok ? (
        <Notice tone="error">Un material de la receta ya no existe: cámbialo para calcular el costo.</Notice>
      ) : (
        <Card>
          <Body>Costo: {formatMoney(preview.totals.costCents)}</Body>
          {preview.totals.references.map((reference) => (
            <Body key={reference.factorId}>
              {reference.label} (×{reference.multiplier}): {formatMoney(reference.priceCents)}
            </Body>
          ))}
          <Body muted>Los adicionales sin factor se suman a su precio. Son precios de referencia: el precio final lo decides al cotizar.</Body>
        </Card>
      )}

      {model && <Toggle label="Activo" value={active} onChange={setActiveState} hint="Un modelo inactivo no aparece al cotizar." />}
      <Row>
        <Button label={saving ? 'Guardando…' : 'Guardar'} onPress={() => void save()} disabled={saving} />
        <Button label="Cancelar" variant="secondary" onPress={() => onDone('')} />
        {model && !confirmDelete && <Button label="Borrar" variant="danger" onPress={() => setConfirmDelete(true)} accessibilityLabel={`Borrar ${model.name}`} />}
      </Row>
      {model && confirmDelete && (
        <Card>
          <Body>¿Borrar “{model.name}”? Si solo ya no se vende, mejor desactívalo.</Body>
          <Row>
            <Button label="Sí, borrar" variant="danger" onPress={() => void remove()} />
            <Button label={model.active ? 'Desactivar' : 'Activar'} variant="secondary" onPress={() => void deactivate()} />
            <Button label="No" variant="secondary" onPress={() => setConfirmDelete(false)} />
          </Row>
        </Card>
      )}
    </Screen>
  );
}

function MaterialPicker({ materials, title, onPick, onCancel }: { materials: MaterialRecord[]; title: string; onPick: (material: MaterialRecord) => void; onCancel: () => void }) {
  const [query, setQuery] = useState('');
  const results = searchMaterials(materials, query);
  return (
    <Screen>
      <Title>{title}</Title>
      <Field label="Buscar material" value={query} onChangeText={setQuery} placeholder="Nombre o sinónimo" autoCapitalize="none" />
      <Button label="Cancelar" variant="secondary" onPress={onCancel} />
      {results.length === 0 ? (
        <Empty title="Sin resultados">
          <Body muted>{materials.length === 0 ? 'No hay materiales activos disponibles.' : `Ningún material coincide con “${query}”.`}</Body>
        </Empty>
      ) : (
        results.map((material) => <ListItem key={material.id} title={material.name} detail={describeMaterial(material)} onPress={() => onPick(material)} />)
      )}
    </Screen>
  );
}
