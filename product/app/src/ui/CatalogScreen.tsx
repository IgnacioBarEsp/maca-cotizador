// Catálogo (#416, 5.3): «Ramos» y «Flores e insumos», con un buscador. Los ramos van en cuadrícula, con foto vertical,
// nombre y precio; las flores e insumos, en renglones con lo que cuesta cada pieza. Tocar abre su ficha. Lo que ya no se
// ofrece espera al final de su lista, y «Cargar desde Excel» dice qué entró, qué se quedó fuera y deja deshacerlo.
import { Plus } from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { FlatList, Platform, StyleSheet, Text, View } from 'react-native';
import { searchMaterials } from '../../../shared/src/domain/catalog';
import { setActive, undoImport, type MaterialRecord, type ModelRecord } from '../catalog/repository';
import { formatMoney } from '../catalog/format';
import { playSound } from '../platform/sounds';
import type { SessionApi } from '../shell/useSession';
import { loadHeadline, newFirst, skippedLine, undoNotice } from './catalogLoad';
import { catalogCardWidth, catalogColumns, insumoRow, nextCatalogTab, offeredFirst, ramoPriceLine, ramoPrices, shortToast, TOAST_ROOM, type CatalogTab } from './catalogView';
import { ImportScreen, pickSheetFile, releaseOnReturn, type ImportStart, type SheetLoad } from './ImportScreen';
import { SystemSheet } from './system/BottomSheet';
import { SystemButton } from './system/Button';
import { EmptyState } from './system/EmptyState';
import { ListRow } from './system/ListRow';
import { Notice } from './system/Notice';
import { PhotoCard, PhotoFrame } from './system/PhotoCard';
import { SearchCreateRow, SystemSearch } from './system/SearchField';
import { SkeletonRows } from './system/Skeleton';
import { useSystem } from './system/SystemProvider';
import { Tabs } from './system/Tabs';
import { ToastProvider, useReserveToastSpace, useToast } from './system/Toast';
import { spacing } from './system/tokens';
import { useTextScale } from './textScale';
import { useImageSource } from './useImage';

export { catalogColumns } from './catalogView';

/** Sin cuenta y sin ramos: el catálogo del taller vive en la cuenta. */
export const NO_ACCOUNT_TITLE = 'Tu catálogo del taller está en tu cuenta';

const TABS: readonly { id: CatalogTab; label: string }[] = [{ id: 'ramos', label: 'Ramos' }, { id: 'insumos', label: 'Flores e insumos' }];

/** Lo que la ficha de un ramo o de un insumo dejó dicho al volver. */
export interface CatalogResult { text: string; tab: CatalogTab; undo?: () => void }

export interface CatalogScreenProps {
  api: SessionApi;
  onOpenRamo: (id: string | null, name?: string) => void;
  onOpenInsumo: (id: string | null, name?: string) => void;
  /** Sin cuenta, el catálogo vacío abre Ajustes › Cuenta. */
  onOpenAccount?: () => void;
  result?: CatalogResult | null;
  onResultSeen?: () => void;
}

export function CatalogScreen(props: CatalogScreenProps) {
  const { c } = useSystem();
  return <View style={[styles.flex, { backgroundColor: c.bg }]}><ToastProvider><Catalog {...props} /></ToastProvider></View>;
}

function Catalog({ api, onOpenRamo, onOpenInsumo, onOpenAccount, result, onResultSeen }: CatalogScreenProps) {
  const { c, t } = useSystem();
  const toast = useToast();
  const reserveToast = useReserveToastSpace('pie');
  const fontScale = useTextScale();
  const [tab, setTab] = useState<CatalogTab>('ramos');
  const [visited, setVisited] = useState(false);
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState('');
  const [importing, setImporting] = useState<ImportStart | null>(null);
  const [hiddenOpen, setHiddenOpen] = useState(false);
  // La última carga de Excel: lo nuevo va primero, con «Deshacer» y lo que se quedó fuera, hasta la siguiente.
  const [lastLoad, setLastLoad] = useState<SheetLoad | null>(null);
  const [undoing, setUndoing] = useState(false);
  const [width, setWidth] = useState(0);
  const lists = useRef<Partial<Record<CatalogTab, FlatList | null>>>({});
  const tabRefs = useRef<Partial<Record<CatalogTab, View | null>>>({});
  const picking = useRef(false);
  const pickerRelease = useRef<(() => void) | null>(null);
  const addingSkipped = useRef<number | null>(null);
  useEffect(() => () => pickerRelease.current?.(), []);

  const catalog = api.catalog;
  const models = useMemo(() => catalog?.models ?? [], [catalog]);
  const materials = useMemo(() => catalog?.materials ?? [], [catalog]);

  // Un aviso corto pasa en 5 segundos, con «Deshacer» si se puede; uno largo se queda arriba de la lista.
  useEffect(() => {
    if (!result) return;
    onResultSeen?.();
    setTab(result.tab);
    const line = addingSkipped.current;
    if (line !== null) setLastLoad((current) => current && { ...current, skipped: current.skipped.filter((entry) => entry.line !== line) });
    addingSkipped.current = null;
    if (result.text.length <= TOAST_ROOM) toast.show({ text: result.text, onUndo: result.undo });
    else setNotice(result.text);
  }, [result]);

  if (!catalog) {
    return (
      <View style={[styles.flex, styles.page]}>
        <Text accessibilityRole="header" style={[t.screenTitle, { color: c.ink }]}>Catálogo</Text>
        <SkeletonRows count={4} kind="tarjeta" active />
      </View>
    );
  }

  const finishImport = (text: string, load?: SheetLoad) => {
    setImporting(null);
    setNotice(load ? load.stopped ?? '' : text);
    if (!load) return;
    setLastLoad(load);
    setTab('insumos');
  };

  if (importing) return <ImportScreen api={api} start={importing} onDone={finishImport} />;

  // El selector se abre dentro del toque, porque el navegador no lo abre de otra forma. Cancelarlo deja elegir otra vez.
  const openImport = () => {
    if (picking.current) return;
    picking.current = true;
    const release = () => { picking.current = false; pickerRelease.current?.(); pickerRelease.current = null; };
    pickerRelease.current?.();
    pickerRelease.current = releaseOnReturn(() => { picking.current = false; });
    pickSheetFile()
      .then((file) => setImporting(file ? { kind: 'file', file } : { kind: 'empty' }))
      .catch(() => setImporting({ kind: 'empty', error: 'No pude leer el archivo. Elígelo otra vez o pega tus celdas.' }))
      .finally(release);
  };

  const undoLoad = async () => {
    if (!lastLoad || undoing) return;
    setUndoing(true);
    const undone = await api.change((deps) => undoImport(deps, lastLoad.created));
    setUndoing(false);
    if (!undone) return;
    setLastLoad(null);
    setNotice(undoNotice(undone.removed, undone.kept));
  };

  // Lo encontrado se lee desde el principio, aunque la lista estuviera recorrida.
  const changeQuery = (text: string) => {
    setQuery(text);
    Object.values(lists.current).forEach((list) => list?.scrollToOffset({ offset: 0, animated: false }));
  };
  const selectTab = (next: CatalogTab, focus = false) => {
    setVisited(true);
    setTab(next);
    setNotice('');
    if (focus) (tabRefs.current[next] as unknown as { focus?: () => void } | null)?.focus?.();
  };
  const onTabKey = (current: CatalogTab, event: KeyboardEvent) => {
    const next = nextCatalogTab(current, event.key);
    if (!next) return;
    event.preventDefault();
    selectTab(next, true);
  };
  const openRamo = (id: string | null, name?: string) => { addingSkipped.current = null; setNotice(''); onOpenRamo(id, name); };
  const openInsumo = (id: string | null, name?: string, skipped: number | null = null) => { addingSkipped.current = skipped; setNotice(''); onOpenInsumo(id, name); };

  const search = query.trim();
  const ramos = offeredFirst(searchMaterials(models.map((model) => ({ ...model, synonyms: [] })), query), search !== '')
    .map(({ id }) => models.find((model) => model.id === id)!);
  const newIds = (lastLoad?.created ?? []).map(({ id }) => id).filter((id) => materials.some((material) => material.id === id));
  const insumos = newFirst(offeredFirst(searchMaterials(materials, query), search !== ''), newIds);
  const withPhotos = materials.some(({ photoKey }) => photoKey);
  const hiddenRamos = models.filter(({ active }) => !active);
  const hiddenInsumos = materials.filter(({ active }) => !active);
  const onRamos = tab === 'ramos';
  const hidden = onRamos ? hiddenRamos : hiddenInsumos;
  const empty = search === '' && (onRamos ? models.length === 0 : materials.length === 0);
  const columns = catalogColumns(width, fontScale);
  const cardWidth = catalogCardWidth(Math.max(0, width - spacing.page * 2), columns);

  const restore = async (entry: ModelRecord | MaterialRecord) => {
    const ok = await api.change((deps) => setActive(deps, onRamos ? 'model' : 'material', entry.id, true).then(() => true));
    if (!ok) return;
    if (hidden.length <= 1) setHiddenOpen(false);
    toast.show({ text: shortToast(`${entry.name} se ofrece otra vez`, 'Se ofrece otra vez') });
  };

  const loaded = !onRamos && lastLoad !== null && (newIds.length > 0 || lastLoad.skipped.length > 0);
  const notices = (side: CatalogTab): ReactNode => (side !== tab || !(api.message || notice || loaded) ? null : (
    <View style={styles.notices}>
      {api.message ? <Notice tone="terracota" text={api.message} /> : null}
      {notice ? <Notice text={notice} /> : null}
      {side === 'insumos' && lastLoad && newIds.length > 0 ? (
        <Notice text={loadHeadline(newIds.length, lastLoad.sourceLabel)}
          action={{ label: undoing ? 'Deshaciendo…' : 'Deshacer', disabled: undoing, accessibilityLabel: `Deshacer la carga de ${lastLoad.sourceLabel}`, onPress: () => void undoLoad() }} />
      ) : null}
      {side === 'insumos' ? lastLoad?.skipped.map((entry) => (
        <Notice key={entry.line} tone="ocre" text={skippedLine(entry)}
          action={{ label: 'Agregar', accessibilityLabel: entry.name ? `Agregar ${entry.name}` : `Agregar la fila ${entry.line}`, onPress: () => openInsumo(null, entry.name ?? '', entry.line) }} />
      )) : null}
    </View>
  ));

  const notFound = (side: CatalogTab) => (
    <View style={styles.notices}>
      <Text accessibilityLiveRegion="polite" style={[t.body, { color: c.meta }]}>{side === 'ramos' ? 'Ningún ramo' : 'Ninguna flor o insumo'} se llama así.</Text>
      <SearchCreateRow query={search} onPress={() => (side === 'ramos' ? openRamo(null, search) : openInsumo(null, search))} />
    </View>
  );

  const emptyRamos = api.session !== null && !api.session.linkedCode && onOpenAccount ? (
    <EmptyState kind="primer-uso" title={NO_ACCOUNT_TITLE} body="Entra con tu cuenta para ver los ramos del taller, o empieza uno en este teléfono."
      action={{ label: 'Entrar con mi cuenta', onPress: onOpenAccount }} secondary={{ label: 'Empezar uno aquí', onPress: () => openRamo(null) }} />
  ) : (
    <EmptyState kind="primer-uso" title="Aún no hay ramos" body="Agrega el primero con su foto y su receta. MACA calcula el precio."
      action={{ label: 'Agregar ramo', onPress: () => openRamo(null) }} />
  );
  const emptyInsumos = (
    <EmptyState kind="primer-uso" title="Aún no hay flores ni insumos" body="Anota lo que compras y cuánto trae cada paquete. MACA calcula cuánto cuesta cada pieza."
      action={{ label: 'Agregar flor o insumo', onPress: () => openInsumo(null) }} secondary={{ label: 'Cargar desde Excel', onPress: openImport }} />
  );

  const tools = (side: CatalogTab) => (search !== '' || (side === 'ramos' ? models : materials).length === 0 ? null : (
    <View style={styles.tools}>
      {(side === 'ramos' ? hiddenRamos : hiddenInsumos).length > 0 ? (
        <ListRow title={side === 'ramos' ? 'Archivados' : 'Ya no se ofrecen'} value={String((side === 'ramos' ? hiddenRamos : hiddenInsumos).length)} onPress={() => setHiddenOpen(true)} divider={side === 'insumos'} />
      ) : null}
      {side === 'insumos' ? <ListRow title="Cargar desde Excel" onPress={openImport} divider={false} /> : null}
    </View>
  ));

  return (
    <View style={styles.flex}>
      <View style={styles.page}>
        <Text accessibilityRole="header" style={[t.screenTitle, { color: c.ink }]}>Catálogo</Text>
        <Tabs items={TABS} value={tab} label="Vistas del catálogo" onChange={selectTab} onKeyDown={onTabKey} tabRef={(id, node) => { tabRefs.current[id] = node; }} />
        <SystemSearch value={query} onChangeText={changeQuery} placeholder={onRamos ? 'Buscar ramo' : 'Buscar flor o insumo'} />
      </View>
      <View style={styles.flex} onLayout={(event) => setWidth(Math.round(event.nativeEvent.layout.width))}>
        {width > 0 ? (
          <FlatList ref={(node) => { lists.current.ramos = node; }} key={`ramos-${columns}`} testID="catalog-panel-ramos" style={onRamos ? styles.flex : styles.off} data={ramos} numColumns={columns} keyExtractor={({ id }) => id}
            contentContainerStyle={styles.grid} columnWrapperStyle={columns > 1 ? styles.gridRow : undefined} keyboardShouldPersistTaps="handled"
            initialNumToRender={8} maxToRenderPerBatch={6} windowSize={5} removeClippedSubviews={Platform.OS !== 'web'}
            renderItem={({ item }) => (
              <CatalogRamoCard api={api} model={item} width={cardWidth} note={item.active ? undefined : 'Archivado'}
                price={ramoPriceLine(ramoPrices(item, materials, catalog.factors))} onPress={() => { playSound('petalo'); openRamo(item.id); }} />
            )}
            ListHeaderComponent={<>{notices('ramos')}</>} ListEmptyComponent={search !== '' ? notFound('ramos') : models.length === 0 ? emptyRamos : null} ListFooterComponent={tools('ramos')} />
        ) : null}
        {visited || !onRamos ? (
          <FlatList ref={(node) => { lists.current.insumos = node; }} testID="catalog-panel-insumos" style={onRamos ? styles.off : styles.flex} data={insumos} keyExtractor={({ id }) => id}
            contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled" initialNumToRender={14} maxToRenderPerBatch={10} windowSize={7}
            renderItem={({ item }) => <InsumoRow api={api} material={item} fresh={newIds.includes(item.id)} photo={withPhotos} onPress={() => openInsumo(item.id)} />}
            ListHeaderComponent={<>{notices('insumos')}</>} ListEmptyComponent={search !== '' ? notFound('insumos') : materials.length === 0 ? emptyInsumos : null} ListFooterComponent={tools('insumos')} />
        ) : null}
      </View>
      {empty ? null : (
        <View onLayout={reserveToast} style={styles.footer}>
          <SystemButton icon={Plus} label={onRamos ? 'Agregar ramo' : 'Agregar flor o insumo'} onPress={() => (onRamos ? openRamo(null) : openInsumo(null))} />
        </View>
      )}
      <SystemSheet open={hiddenOpen} title={onRamos ? 'Ramos archivados' : 'Ya no se ofrecen'} onClose={() => setHiddenOpen(false)}>
        <View>
          {hidden.map((entry) => (
            <ListRow key={entry.id} title={entry.name} chevron={false} onPress={() => { setHiddenOpen(false); if (onRamos) openRamo(entry.id); else openInsumo(entry.id); }}
              trailing={<SystemButton level="terciario" inline label="Ofrecer" accessibilityLabel={`Ofrecer ${entry.name} otra vez`} onPress={() => restore(entry)} />} />
          ))}
        </View>
      </SystemSheet>
    </View>
  );
}

function InsumoRow({ api, material, fresh, photo, onPress }: { api: SessionApi; material: MaterialRecord; fresh: boolean; photo: boolean; onPress: () => void }) {
  const { uri, pending } = useImageSource(api, material.photoKey);
  const row = insumoRow(material, fresh);
  return <ListRow title={row.title} meta={row.meta} value={row.value} accessibilityLabel={row.spoken} onPress={onPress}
    leading={photo ? <PhotoFrame uri={uri} pending={pending} size="mini" /> : undefined} />;
}

/** La tarjeta de un ramo: foto 4:5, nombre y precio. «Venta en tienda» usa la misma. */
export function CatalogRamoCard({ api, model, price, note, onPress, width }: {
  api: SessionApi; model: ModelRecord; price: string | number | null; note?: string; onPress: () => void; width?: number;
}) {
  const { uri, pending } = useImageSource(api, model.photoKey);
  const figure = typeof price === 'number' ? formatMoney(price) : price;
  return <PhotoCard title={model.name} price={figure ?? undefined} note={figure === null ? 'Revisa la receta' : note} uri={uri} pending={pending} onPress={onPress} style={width ? { width } : styles.fill} />;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  off: { display: 'none' },
  fill: { alignSelf: 'stretch' },
  page: { paddingHorizontal: spacing.page, paddingTop: spacing.s16, paddingBottom: spacing.s12, gap: spacing.s12 },
  grid: { paddingHorizontal: spacing.page, paddingTop: spacing.s4, paddingBottom: spacing.s24, gap: spacing.s16 },
  gridRow: { gap: spacing.s12, alignItems: 'flex-start' },
  list: { paddingHorizontal: spacing.page, paddingBottom: spacing.s24 },
  notices: { gap: spacing.s8 },
  tools: { marginTop: spacing.s16 },
  footer: { paddingHorizontal: spacing.page, paddingVertical: spacing.s12 },
});
