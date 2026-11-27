// A bouquet of the catalog: its photo, «¿Qué lleva este ramo?» with − and +, sizes, and its price at 100 % computed
// with today's prices (deck slides 4 and 5; CA-CAT-03 to CA-CAT-05). Saving makes it the recipe of future quotes.
import * as Crypto from 'expo-crypto';
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LIST_MAX_ITEMS } from '../../../shared/src/domain/dictionary';
import { searchMaterials, type RecipeLine, type Variant } from '../../../shared/src/domain/catalog';
import { keepImage, newImageKey, toDataUri } from '../catalog/images';
import { formatMoney, parseMultiplier, parseQuantity } from '../catalog/format';
import { modelCost, modelInputOf, removeModel, saveModel, setActive, type MaterialRecord, type ModelRecord } from '../catalog/repository';
import { takePhoto } from '../platform/photo';
import type { SessionApi } from '../shell/useSession';
import { bouquetFor } from './art';
import { BackBar, Body, Button, Card, Chips, Empty, Eyebrow, Field, ListItem, Notice, Photo, Row, Screen, SearchBox, Stepper, Tag, Title, Toggle, useBack } from './kit';
import { KIND_GROUPS, baseFactor, priceLine, referenceName, unitWord } from './labels';
import { color, fontAssets, radius, space, type } from './theme';
import { rememberImage, useImage } from './useImage';

const MAX_ALTERNATIVES = 10;
const MAX_SIZES = 10;

interface LineDraft {
  key: string;
  materialId: string;
  measure: 'unidad' | 'paquete';
  qty: string;
  alternatives: string[];
  note: string;
  open: boolean;
}

interface SizeDraft {
  id: string;
  label: string;
  multiplier: string;
}

let counter = 0;
const draftKey = () => `l${Date.now().toString(36)}${(counter++).toString(36)}`;

export function RamoScreen({ api, model, onDone, onQuote }: { api: SessionApi; model: ModelRecord | null; onDone: (notice: string) => void; onQuote: (model: ModelRecord) => void }) {
  const catalog = api.catalog;
  const [name, setName] = useState(model?.name ?? '');
  const [description, setDescription] = useState(model?.description ?? '');
  const [active, setActiveState] = useState(model?.active ?? true);
  const [photoKey, setPhotoKey] = useState<string | null>(model?.photoKey ?? null);
  const [lines, setLines] = useState<LineDraft[]>(() =>
    (model?.recipe ?? []).map((line) => ({ key: draftKey(), materialId: line.materialId, measure: line.measure, qty: line.qty, alternatives: [...line.alternatives], note: line.note ?? '', open: false })));
  const [sizes, setSizes] = useState<SizeDraft[]>(() => (model?.variants ?? []).map((variant) => ({ ...variant })));
  const [picking, setPicking] = useState<{ mode: 'line' } | { mode: 'alternative'; key: string } | { mode: 'replace'; key: string } | null>(null);
  const [sizeShown, setSizeShown] = useState<string>('base');
  const [problem, setProblem] = useState('');
  const [photoNote, setPhotoNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [more, setMore] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [base] = useState(() => (model ? modelInputOf(model) : undefined));
  const photoUri = useImage(api, photoKey);
  // Back with unsaved changes asks first instead of dropping the recipe (review minor).
  const goBack = () => (picking ? setPicking(null) : dirty && !leaving ? setLeaving(true) : onDone(''));
  useBack(() => goBack(), api.phase === 'lista');

  const materials = useMemo(() => catalog?.materials ?? [], [catalog]);
  const byId = useMemo(() => new Map(materials.map((material) => [material.id, material])), [materials]);
  const factors = catalog?.factors ?? [];

  const parsedLines = lines.map((line) => ({ line, qty: parseQuantity(line.qty) }));
  const parsedSizes = sizes.map((size) => ({ size, multiplier: parseMultiplier(size.multiplier) }));
  const linesValid = lines.length > 0 && parsedLines.every((entry) => entry.qty !== null);
  const sizesValid = parsedSizes.every((entry) => entry.multiplier !== null && entry.size.label.trim() !== '');
  const recipe: RecipeLine[] = parsedLines.map(({ line, qty }) => ({ materialId: line.materialId, measure: line.measure, qty: qty ?? '0', alternatives: line.alternatives, note: line.note }));
  const variantList: Variant[] = parsedSizes.map(({ size, multiplier }) => ({ id: size.id, label: size.label, multiplier: multiplier ?? '0' }));
  const preview = linesValid && sizesValid
    ? modelCost({ id: model?.id ?? 'nuevo', name, recipe, variants: variantList, active }, materials, factors, sizeShown === 'base' ? null : sizeShown)
    : null;
  const mainFactor = baseFactor(factors);
  const look = bouquetFor(model?.id ?? (name || 'nuevo'));
  const snapshot = JSON.stringify({ name, description, photoKey, active, sizes, lines: lines.map((line) => [line.materialId, line.measure, line.qty, line.alternatives, line.note]) });
  const [initial] = useState(snapshot);
  const dirty = model === null || snapshot !== initial;

  const updateLine = (key: string, patch: Partial<LineDraft>) => setLines((current) => current.map((line) => (line.key === key ? { ...line, ...patch } : line)));

  if (!catalog) return null;

  if (picking) {
    const target = picking.mode === 'line' ? null : lines.find((line) => line.key === picking.key);
    const exclude = picking.mode === 'alternative' ? new Set([target?.materialId ?? '', ...(target?.alternatives ?? [])]) : new Set<string>();
    return (
      <InsumoPicker
        materials={materials.filter((material) => material.active && !exclude.has(material.id))}
        title={picking.mode === 'alternative' ? 'Elige con qué se puede cambiar' : picking.mode === 'replace' ? 'Elige con qué cambiarlo' : '¿Qué le agregas?'}
        onCancel={() => setPicking(null)}
        onPick={(material) => {
          if (picking.mode === 'line') {
            const measure = material.unitsPerPackage > 1 && (material.kind === 'follaje' || material.kind === 'surtido') ? 'paquete' : 'unidad';
            setLines((current) => [...current, { key: draftKey(), materialId: material.id, measure, qty: measure === 'paquete' ? '0.5' : '1', alternatives: [], note: '', open: false }]);
          } else if (picking.mode === 'replace') {
            updateLine(picking.key, { materialId: material.id, alternatives: (target?.alternatives ?? []).filter((id) => id !== material.id) });
          } else {
            updateLine(picking.key, { alternatives: [...(target?.alternatives ?? []), material.id] });
          }
          setPicking(null);
        }}
      />
    );
  }

  const choosePhoto = async (source: 'camera' | 'library') => {
    setPhotoNote('');
    const result = await takePhoto(source);
    if ('cancelled' in result) return;
    if ('problem' in result) {
      setPhotoNote(result.problem);
      return;
    }
    const session = api.session;
    if (!session) return;
    const key = newImageKey((count) => Crypto.getRandomBytes(count));
    try {
      await keepImage(session.store, key, result.image);
      rememberImage(key, toDataUri(result.image));
      setPhotoKey(key);
    } catch (error) {
      setPhotoNote(error instanceof Error ? error.message : 'No se pudo guardar la foto.');
    }
  };

  const save = async () => {
    if (name.trim() === '' || !linesValid || !sizesValid) {
      setProblem(name.trim() === '' ? 'Escribe el nombre del ramo.' : lines.length === 0 ? 'Agrega al menos una flor o insumo.' : 'Revisa las cantidades y los tamaños marcados en rojo.');
      return;
    }
    setSaving(true);
    const result = await api.change((deps) => saveModel(deps, model?.id ?? null, { name, description, photoKey, recipe, variants: variantList, active }, base));
    setSaving(false);
    if (!result) return;
    onDone(result.duplicates.length > 0 ? `Se guardó “${name.trim()}”. Ojo: ya había otro ramo con ese nombre.` : `Se guardó “${name.trim()}”.`);
  };

  const remove = async () => {
    if (!model) return;
    const ok = await api.change((deps) => removeModel(deps, model.id).then(() => true));
    if (ok) onDone(`Se borró “${model.name}”.`);
  };

  const toggleOffer = async () => {
    if (!model) return;
    const ok = await api.change((deps) => setActive(deps, 'model', model.id, !model.active).then(() => true));
    if (ok) onDone(model.active ? `“${model.name}” ya no se ofrece al cotizar.` : `“${model.name}” se ofrece otra vez.`);
  };

  return (
    <View style={styles.flex}>
      <BackBar label="Catálogo" onPress={goBack} right={<Tag tone={dirty ? 'gold' : 'sage'}>{dirty ? 'Sin guardar' : 'Guardado'}</Tag>} />
      {leaving && (
        <View style={styles.leave}>
          <Notice tone="warn">Tienes cambios sin guardar en este ramo.</Notice>
          <Row>
            <Button compact label="Seguir editando" onPress={() => setLeaving(false)} />
            <Button compact variant="secondary" label="Salir sin guardar" onPress={() => onDone('')} />
          </Row>
        </View>
      )}
      <Screen footer={<View style={styles.footer}>{model?.active && !dirty
        ? <Button label="Cotizar este ramo" onPress={() => onQuote(model)} />
        : <Button label={saving ? 'Guardando…' : 'Guardar ramo'} onPress={() => void save()} disabled={saving} />}</View>}>
        <View>
          <Photo uri={photoUri} fallback={look} height={190} />
          <View style={styles.photoActions}>
            <Button compact variant="secondary" icon="camera" label={photoUri ? 'Cambiar foto' : 'Tomar foto'} onPress={() => void choosePhoto('camera')} style={styles.photoButton} />
            <Button compact variant="secondary" label="Elegir de tus fotos" onPress={() => void choosePhoto('library')} style={styles.photoButton} />
          </View>
          {photoNote !== '' && <Notice tone="warn">{photoNote}</Notice>}
          {photoKey && <Button compact variant="quiet" label="Quitar la foto" onPress={() => setPhotoKey(null)} />}
        </View>

        <Field label="Nombre del ramo" value={name} onChangeText={setName} placeholder="Por ejemplo, Ramo Primavera" autoCapitalize="sentences" error={problem !== '' && name.trim() === '' ? 'Escribe el nombre.' : null} />

        <View style={styles.gapSm}>
          <Eyebrow>Receta</Eyebrow>
          <Title size="title">¿Qué lleva este ramo?</Title>
        </View>

        {lines.length === 0 ? (
          <Card>
            <Body muted>Agrega las flores, el follaje, el papel y lo demás que lleva. Las cantidades se ajustan con − y +.</Body>
          </Card>
        ) : (
          <Card style={styles.recipeCard}>
            {lines.map((line, index) => {
              const material = byId.get(line.materialId);
              const qty = Number(line.qty);
              const unit = line.measure === 'paquete' ? unitWord('paquete', qty) : unitWord(material?.recipeUnit ?? 'pieza', qty);
              return (
                <View key={line.key} style={[styles.line, index > 0 && styles.lineBorder]}>
                  <View style={styles.lineTop}>
                    <View style={styles.flexText}>
                      <Text style={type.strong}>{material ? material.name : 'Ya no está en tu catálogo'}</Text>
                      <Text style={type.small}>{material ? priceLine(material) : 'Cámbialo por otro'}</Text>
                    </View>
                    <Stepper value={line.qty} onChange={(value) => updateLine(line.key, { qty: value })} step={line.measure === 'paquete' ? 0.5 : 1} unit={unit} name={material?.name ?? 'esta línea'} invalid={parseQuantity(line.qty) === null} />
                  </View>
                  <Row style={styles.lineLinks}>
                    <Button compact variant="quiet" label={line.open ? 'Cerrar opciones' : 'Opciones'} onPress={() => updateLine(line.key, { open: !line.open })} accessibilityLabel={`Opciones de ${material?.name ?? 'la línea'}`} />
                    {line.alternatives.length > 0 && <Text style={type.small}>Se puede cambiar por {line.alternatives.map((id) => byId.get(id)?.name ?? 'otro').join(', ')}</Text>}
                  </Row>
                  {line.open && (
                    <View style={styles.options}>
                      {material && material.unitsPerPackage > 1 && (
                        <Chips label="Se cuenta en (la cantidad vuelve a empezar)" options={['unidad', 'paquete'] as const} value={line.measure} onChange={(measure) => updateLine(line.key, { measure, qty: measure === 'paquete' ? '0.5' : '1' })} names={{ unidad: unitWord(material.recipeUnit, 2), paquete: 'paquetes' }} />
                      )}
                      <Field label="Nota (opcional)" value={line.note} onChangeText={(note) => updateLine(line.key, { note })} placeholder="Por ejemplo, el color" />
                      <Row>
                        {line.alternatives.length < MAX_ALTERNATIVES && <Button compact variant="secondary" label="Se puede cambiar por…" onPress={() => setPicking({ mode: 'alternative', key: line.key })} />}
                        {line.alternatives.length > 0 && <Button compact variant="quiet" label="Quitar las opciones de cambio" onPress={() => updateLine(line.key, { alternatives: [] })} />}
                        <Button compact variant="secondary" label="Cambiar por otro" onPress={() => setPicking({ mode: 'replace', key: line.key })} />
                        <Button compact variant="danger" label="Quitar" onPress={() => setLines((current) => current.filter((entry) => entry.key !== line.key))} accessibilityLabel={`Quitar ${material?.name ?? 'esta línea'} del ramo`} />
                      </Row>
                    </View>
                  )}
                </View>
              );
            })}
          </Card>
        )}
        {lines.length < LIST_MAX_ITEMS && <Button variant="secondary" icon="plus" label="Agregar flor o insumo" onPress={() => setPicking({ mode: 'line' })} />}

        <View style={styles.gapSm}>
          <Eyebrow>Tamaños</Eyebrow>
          <Body muted>Un tamaño multiplica todas las cantidades. Por ejemplo, «Grande» ×1.5.</Body>
        </View>
        {sizes.map((size, index) => (
          <Card key={size.id}>
            <Field label={`Nombre del tamaño ${index + 1}`} value={size.label} onChangeText={(label) => setSizes((current) => current.map((entry) => (entry.id === size.id ? { ...entry, label } : entry)))} placeholder="Grande" error={size.label.trim() === '' && problem !== '' ? 'Ponle nombre.' : null} />
            <Field label="Multiplica las cantidades por" value={size.multiplier} onChangeText={(multiplier) => setSizes((current) => current.map((entry) => (entry.id === size.id ? { ...entry, multiplier } : entry)))} keyboardType="decimal-pad" error={parseMultiplier(size.multiplier) === null ? 'Un número mayor que cero, como 1.5 o 2.' : null} />
            <Button compact variant="danger" label="Quitar tamaño" onPress={() => { setSizes((current) => current.filter((entry) => entry.id !== size.id)); setSizeShown('base'); }} />
          </Card>
        ))}
        {sizes.length < MAX_SIZES && <Button variant="secondary" icon="plus" label="Agregar tamaño" onPress={() => setSizes((current) => [...current, { id: `v${draftKey()}`, label: '', multiplier: '1.5' }])} />}

        {variantList.length > 0 && sizesValid && (
          <Chips label="Ver el precio del tamaño" options={['base', ...variantList.map((variant) => variant.id)]} value={sizeShown} onChange={setSizeShown} names={Object.fromEntries([['base', 'Normal'], ...variantList.map((variant) => [variant.id, variant.label || 'Sin nombre'])])} />
        )}
        {preview === null ? (
          <Body muted>Cuando la receta esté completa verás aquí su precio.</Body>
        ) : !preview.ok ? (
          <Notice tone="error">Una flor o insumo de la receta ya no está en tu catálogo: cámbialo para ver el precio.</Notice>
        ) : (
          <PriceBox
            main={preview.totals.references.find((reference) => reference.factorId === mainFactor?.id)?.priceCents ?? 0}
            mainLabel={mainFactor ? `Precio ${referenceName(mainFactor)}` : 'Precio'}
            others={preview.totals.references.filter((reference) => reference.factorId !== mainFactor?.id).map((reference) => {
              const factor = factors.find((entry) => entry.id === reference.factorId);
              return `${factor ? referenceName(factor) : reference.label}: ${formatMoney(reference.priceCents)}`;
            })}
            cost={preview.totals.costCents}
          />
        )}

        {problem !== '' && <Notice tone="error">{problem}</Notice>}
        {api.message !== '' && <Notice tone="error">{api.message}</Notice>}

        <Button variant="quiet" label={more ? 'Ocultar más opciones' : 'Más opciones'} onPress={() => setMore(!more)} />
        {more && (
          <Card>
            <Field label="Descripción para la cotización (opcional)" value={description} onChangeText={setDescription} multiline placeholder="Por ejemplo, rosas rojas envueltas en papel coreano" />
            {model && <Toggle label="Se ofrece al cotizar" value={active} onChange={setActiveState} hint="Apágalo si por ahora no lo vendes; no se borra." />}
            {model && !confirmDelete && <Button variant="danger" label="Borrar este ramo" onPress={() => setConfirmDelete(true)} />}
            {model && confirmDelete && (
              <View style={styles.gapSm}>
                <Body>¿Borrar «{model.name}»? Si solo no lo vendes por ahora, mejor deja de ofrecerlo.</Body>
                <Row>
                  <Button compact variant="danger" label="Sí, borrar" onPress={() => void remove()} />
                  <Button compact variant="secondary" label={model.active ? 'Dejar de ofrecerlo' : 'Ofrecerlo otra vez'} onPress={() => void toggleOffer()} />
                  <Button compact variant="quiet" label="No" onPress={() => setConfirmDelete(false)} />
                </Row>
              </View>
            )}
          </Card>
        )}
      </Screen>
    </View>
  );
}

export function PriceBox({ main, mainLabel, others, cost }: { main: number; mainLabel: string; others: string[]; cost: number }) {
  return (
    <View style={styles.priceBox} accessibilityLabel={`${mainLabel}: ${formatMoney(main)}. ${others.join('. ')}. Te cuesta ${formatMoney(cost)}.`}>
      <View style={styles.gapXs}>
        <Text style={type.eyebrow}>{mainLabel}</Text>
        <Text style={type.bigPrice}>{formatMoney(main)}</Text>
      </View>
      <View style={styles.priceOthers}>
        {others.map((line) => <Text key={line} style={styles.priceOther}>{line}</Text>)}
        <Text style={type.small}>Te cuesta {formatMoney(cost)}</Text>
      </View>
    </View>
  );
}

function InsumoPicker({ materials, title, onPick, onCancel }: { materials: MaterialRecord[]; title: string; onPick: (material: MaterialRecord) => void; onCancel: () => void }) {
  const [query, setQuery] = useState('');
  const results = searchMaterials(materials, query);
  const ids = new Set(results.map((material) => material.id));
  return (
    <View style={styles.flex}>
      <BackBar label="El ramo" onPress={onCancel} />
      <Screen>
        <Title size="title">{title}</Title>
        <SearchBox value={query} onChangeText={setQuery} placeholder="Busca una flor o un insumo" />
        {results.length === 0 ? (
          <Empty title="No lo encontré">
            <Body muted center>{materials.length === 0 ? 'Primero agrega flores e insumos en tu catálogo.' : `Nada coincide con «${query}».`}</Body>
          </Empty>
        ) : (
          KIND_GROUPS.map((group) => {
            const items = materials.filter((material) => ids.has(material.id) && (group.kinds as string[]).includes(material.kind));
            if (items.length === 0) return null;
            return (
              <View key={group.title} style={styles.gapSm}>
                <Text style={type.label}>{group.title}</Text>
                {items.map((material) => <ListItem key={material.id} title={material.name} detail={priceLine(material)} onPress={() => onPick(material)} />)}
              </View>
            );
          })
        )}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: color.cream },
  flexText: { flex: 1, gap: 2, minWidth: 110 },
  gapXs: { gap: space.xs },
  gapSm: { gap: space.sm },
  leave: { paddingHorizontal: space.xl, paddingBottom: space.sm, gap: space.sm },
  footer: { paddingHorizontal: space.xl, paddingVertical: space.md, backgroundColor: color.cream, borderTopWidth: 1, borderTopColor: color.line },
  photoActions: { flexDirection: 'row', gap: space.sm, marginTop: space.sm },
  photoButton: { flex: 1 },
  recipeCard: { padding: 0, gap: 0 },
  line: { paddingHorizontal: space.lg, paddingVertical: space.md, gap: 4 },
  lineBorder: { borderTopWidth: 1, borderTopColor: color.line },
  lineTop: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'space-between', gap: space.sm },
  lineLinks: { marginLeft: -space.lg },
  options: { gap: space.md, paddingTop: space.sm },
  priceBox: { backgroundColor: color.softGold, borderRadius: radius.lg, padding: space.lg, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: space.md },
  priceOthers: { alignItems: 'flex-end', gap: 2 },
  priceOther: { fontFamily: fontAssets.sans, fontSize: 13, color: color.text },
});
