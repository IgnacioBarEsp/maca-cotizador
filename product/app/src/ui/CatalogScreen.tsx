// «Catálogo» (alternativa B, ronda 4, #120): pestañas accesibles «Ramos» e «Insumos» arriba, buscador compartido,
// cuadrícula fotográfica de columnas parejas en ambos lados con desplazamiento vertical independiente, «+» directo
// para el lado activo, «Cargar desde Excel» y disponibilidad al final, y dos puntos indicadores al pie.
// P-04 A (#245): «Cargar desde Excel» abre el selector del sistema; lo que entra vuelve primero en Insumos, marcado
// «Nuevo», con «Deshacer» y «Agregar» para cada fila que quedó fuera. Ambos viven hasta salir de Catálogo o la
// siguiente carga.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import {
  FlatList, Platform, ScrollView, StyleSheet, Text, View,
  type NativeScrollEvent, type NativeSyntheticEvent, type ViewStyle,
} from 'react-native';
import { searchMaterials } from '../../../shared/src/domain/catalog';
import { formatMoney, keepTogether } from '../catalog/format';
import { undoImport, type MaterialRecord, type ModelRecord } from '../catalog/repository';
import { playSound } from '../platform/sounds';
import type { SessionApi } from '../shell/useSession';
import { Icon, bouquetFor } from './art';
import { loadHeadline, newFirst, skippedLine, undoNotice } from './catalogLoad';
import { ImportScreen, pickSheetFile, releaseOnReturn, type ImportStart, type SheetLoad } from './ImportScreen';
import { InsumoScreen } from './InsumoScreen';
import { Button, displayTitle, Empty, Photo, SearchBox, Tap, TextAction, Toggle, scalableSize, useReducedMotion } from './kit';
import { basePriceOf, recipeSummary, unitWord } from './labels';
import { RamoScreen } from './RamoScreen';
import { LARGE_TEXT, TITLE_MAX_SCALE, useTextScale } from './textScale';
import { TARGET, color, fontAssets, radius, space, type } from './theme';
import { useImageSource } from './useImage';

export type CatalogTab = 'ramos' | 'insumos';
const HIDDEN_SIDE_DELAY_MS = 400;
type View_ = null | { kind: 'ramo'; model: ModelRecord | null } | { kind: 'insumo'; material: MaterialRecord | null; name?: string }
  | { kind: 'importar'; start: ImportStart };

const TABS: readonly { id: CatalogTab; label: string; addLabel: string }[] = [
  { id: 'ramos', label: 'Ramos', addLabel: 'Agregar un ramo' },
  { id: 'insumos', label: 'Insumos', addLabel: 'Agregar flor o insumo' },
];

export function catalogColumns(width: number, fontScale = 1): number {
  const effectiveWidth = width / Math.max(fontScale, 1);
  if (effectiveWidth >= 900) return 4;
  if (effectiveWidth >= 600) return 3;
  if (fontScale > 1 && effectiveWidth < 340) return 1;
  return 2;
}

export function catalogCardWidth(innerWidth: number, columns: number): number {
  return innerWidth > 0 ? Math.floor((innerWidth - space.md * (columns - 1)) / columns) : 0;
}

export function catalogPageForOffset(offsetX: number, pageWidth: number): CatalogTab {
  if (pageWidth <= 0) return 'ramos';
  return offsetX >= pageWidth / 2 ? 'insumos' : 'ramos';
}

export function nextCatalogTab(current: CatalogTab, key: string): CatalogTab | null {
  if (key === 'Home') return 'ramos';
  if (key === 'End') return 'insumos';
  if (key === 'ArrowLeft' || key === 'ArrowRight') return current === 'ramos' ? 'insumos' : 'ramos';
  return null;
}

export function insumoDetail(material: MaterialRecord): string {
  return material.unitsPerPackage === 1
    ? `por ${material.recipeUnit}`
    : `paquete de ${material.unitsPerPackage} ${unitWord(material.recipeUnit, material.unitsPerPackage)}`;
}

/** A stored package price of 0 is valid (a gift, a leftover): only a missing or broken number lacks a price (R-03). */
export function hasPackagePrice(material: Pick<MaterialRecord, 'packagePriceCents'>): boolean {
  return Number.isFinite(material.packagePriceCents) && material.packagePriceCents >= 0;
}

const pagerWebStyle = Platform.OS === 'web'
  ? ({ scrollSnapType: 'x mandatory', overscrollBehaviorX: 'contain', scrollbarWidth: 'none' } as unknown as ViewStyle)
  : undefined;
const panelWebStyle = Platform.OS === 'web'
  ? ({ scrollSnapAlign: 'start', scrollSnapStop: 'always' } as unknown as ViewStyle)
  : undefined;
const listWebStyle = Platform.OS === 'web'
  ? ({ overscrollBehaviorY: 'contain', scrollbarWidth: 'none' } as unknown as ViewStyle)
  : undefined;

/** P-31 B: the empty Ramos tab of a phone without an account. */
export const NO_ACCOUNT_TITLE = 'Tu catálogo del taller está en tu cuenta';

export function CatalogScreen({ api, onQuote, onGuardChange, onOpenAccount }: {
  api: SessionApi; onQuote: (model: ModelRecord) => void; onGuardChange?: (guard: null | ((onLeave?: () => void) => boolean)) => void;
  /** P-31 B: without an account the empty catalog says where the workshop's one lives and opens Ajustes › Cuenta. */
  onOpenAccount?: () => void;
}) {
  const withoutAccount = api.session !== null && !api.session.linkedCode;
  const [tab, setTab] = useState<CatalogTab>('ramos');
  const [open, setOpen] = useState<View_>(null);
  const [query, setQuery] = useState('');
  const [showHidden, setShowHidden] = useState(false);
  const [notice, setNotice] = useState('');
  // The last sheet load: its new supplies go first marked «Nuevo», with «Deshacer» and the rows that stayed out. It
  // lives while Catálogo is open (leaving the tab unmounts it) and the next load replaces it (P-04, #245).
  const [lastLoad, setLastLoad] = useState<SheetLoad | null>(null);
  const [undoing, setUndoing] = useState(false);
  const picking = useRef(false);
  const pickerRelease = useRef<(() => void) | null>(null);
  const addingSkipped = useRef<number | null>(null);
  const [pagerWidth, setPagerWidth] = useState(0);
  const [pagerHeight, setPagerHeight] = useState(0);
  // Opening Catálogo prepares only the visible side's photos; the hidden side's grid mounts a moment later, or as soon
  // as the person swipes or picks it (R-06: both grids at once cost an ~80 ms frame on the Galaxy S21).
  const [bothSides, setBothSides] = useState(false);
  const fontScale = useTextScale();
  const reduced = useReducedMotion();

  const pagerRef = useRef<ScrollView>(null);
  const ramosListRef = useRef<FlatList<ModelRecord>>(null);
  const insumosListRef = useRef<FlatList<MaterialRecord>>(null);
  const tabRefs = useRef<Record<CatalogTab, View | null>>({ ramos: null, insumos: null });
  const panelRefs = useRef<Record<CatalogTab, View | null>>({ ramos: null, insumos: null });
  const scrollOffsets = useRef<Record<CatalogTab, number>>({ ramos: 0, insumos: 0 });
  const scrollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const programmaticTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const programmaticTarget = useRef<CatalogTab | null>(null);
  const restoring = useRef<Record<CatalogTab, boolean>>({ ramos: false, insumos: false });
  const restoreTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const catalog = api.catalog;
  const models = useMemo(() => catalog?.models ?? [], [catalog]);
  const materials = useMemo(() => catalog?.materials ?? [], [catalog]);

  const activeIndex = tab === 'ramos' ? 0 : 1;
  const columns = catalogColumns(pagerWidth, fontScale);
  const innerWidth = Math.max(0, pagerWidth - space.xl * 2);
  const cardWidth = catalogCardWidth(innerWidth, columns);

  useEffect(() => () => {
    if (scrollTimer.current) clearTimeout(scrollTimer.current);
    if (programmaticTimer.current) clearTimeout(programmaticTimer.current);
    if (restoreTimer.current) clearTimeout(restoreTimer.current);
    pickerRelease.current?.();
  }, []);

  useEffect(() => {
    if (bothSides || catalog === null) return;
    const timer = setTimeout(() => setBothSides(true), HIDDEN_SIDE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [bothSides, catalog === null]);

  useLayoutEffect(() => {
    if (pagerWidth <= 0 || open !== null) return;
    if (scrollTimer.current) clearTimeout(scrollTimer.current);
    pagerRef.current?.scrollTo({ x: activeIndex * pagerWidth, animated: false });
  }, [pagerWidth, open]);

  function restoreScroll(side: CatalogTab) {
    const list = side === 'ramos' ? ramosListRef.current : insumosListRef.current;
    list?.scrollToOffset({ offset: scrollOffsets.current[side], animated: false });
  }

  // Returning from an item, or crossing 600/900 px (which remounts both grids with new columns), restores each side's
  // own vertical position. A grid that has not measured its cards by the next frame clamps the offset, so for a second
  // each side retries whenever its content grows (R-10).
  useEffect(() => {
    if (open !== null) return;
    restoring.current = { ramos: scrollOffsets.current.ramos > 0, insumos: scrollOffsets.current.insumos > 0 };
    const frame = requestAnimationFrame(() => {
      restoreScroll('ramos');
      restoreScroll('insumos');
    });
    if (restoreTimer.current) clearTimeout(restoreTimer.current);
    restoreTimer.current = setTimeout(() => { restoring.current = { ramos: false, insumos: false }; }, 1000);
    return () => cancelAnimationFrame(frame);
  }, [open, columns]);

  // A hidden grid, or one still measuring its cards, clamps the offset: that scroll is not the person moving the list,
  // so it never overwrites the saved position. Any other movement is the person's and ends the retries.
  function handleListScroll(side: CatalogTab, event: NativeSyntheticEvent<NativeScrollEvent>) {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    const maxY = contentSize.height - layoutMeasurement.height;
    if (layoutMeasurement.height <= 0 || maxY <= 0) return;
    if (contentOffset.y >= maxY - 2 && scrollOffsets.current[side] > maxY + 2) return;
    if (Math.abs(contentOffset.y - scrollOffsets.current[side]) > 2) restoring.current[side] = false;
    scrollOffsets.current[side] = contentOffset.y;
  }

  // On the web the hidden side stays painted for the swipe, so it is made inert: its cards, the Excel row and the
  // switch leave the Tab order and cannot be activated while the other side is selected (R-15).
  useLayoutEffect(() => {
    if (Platform.OS !== 'web') return;
    for (const side of ['ramos', 'insumos'] as const) {
      const node = panelRefs.current[side] as unknown as HTMLElement | null;
      if (!node || typeof node.setAttribute !== 'function') continue;
      if (side === tab) node.removeAttribute('inert');
      else node.setAttribute('inert', '');
    }
  }, [tab, catalog !== null]);

  if (!catalog) return null;

  const finish = (text: string, load?: SheetLoad) => {
    const skippedLineAdded = addingSkipped.current;
    addingSkipped.current = null;
    if (load) {
      // The load shows itself in Insumos, first and marked, so the text notice would only repeat it; a load stopped
      // half way says why above what entered (review Minor 1).
      setLastLoad(load);
      setNotice(load.stopped ?? '');
      setOpen(null);
      scrollOffsets.current.insumos = 0;
      setTab('insumos');
      setBothSides(true);
      return;
    }
    // A row that stayed out and was then saved by hand leaves the list of what stayed out.
    if (skippedLineAdded !== null && text !== '') {
      setLastLoad((current) => current && { ...current, skipped: current.skipped.filter((entry) => entry.line !== skippedLineAdded) });
    }
    setNotice(text);
    setOpen(null);
  };

  // The picker opens inside the tap (a browser blocks it otherwise) and the plan arrives already read. A cancelled
  // picker opens the same screen empty, where the florist can choose again, load the whole catalog or paste cells.
  const openImport = () => {
    if (picking.current) return;
    picking.current = true;
    // A picker closed without any event never settles the promise: coming back to the page frees the button (Minor 2).
    pickerRelease.current?.();
    pickerRelease.current = releaseOnReturn(() => { picking.current = false; });
    pickSheetFile()
      .then((file) => openSheet({ kind: 'importar', start: file ? { kind: 'file', file } : { kind: 'empty' } }))
      .catch(() => openSheet({ kind: 'importar', start: { kind: 'empty', error: 'No pude leer el archivo. Elígelo otra vez o pega tus celdas.' } }))
      .finally(() => {
        picking.current = false;
        pickerRelease.current?.();
        pickerRelease.current = null;
      });
  };

  const undoLoad = async () => {
    if (!lastLoad || undoing) return;
    setUndoing(true);
    try {
      const result = await api.change((deps) => undoImport(deps, lastLoad.created));
      if (result) {
        setLastLoad(null);
        setNotice(undoNotice(result.removed, result.kept));
      }
    } finally {
      setUndoing(false);
    }
  };

  const selectTab = (next: CatalogTab, focusTab = false) => {
    if (scrollTimer.current) clearTimeout(scrollTimer.current);
    if (programmaticTimer.current) clearTimeout(programmaticTimer.current);
    programmaticTarget.current = next;
    setBothSides(true);
    setTab(next);
    setNotice('');
    if (pagerWidth > 0) {
      pagerRef.current?.scrollTo({ x: (next === 'ramos' ? 0 : 1) * pagerWidth, animated: !reduced });
    }
    programmaticTimer.current = setTimeout(() => {
      programmaticTarget.current = null;
    }, reduced ? 60 : 350);
    if (focusTab && Platform.OS === 'web') {
      (tabRefs.current[next] as unknown as { focus?: () => void } | null)?.focus?.();
    }
  };

  // Opening a sheet settles the side it belongs to, so a swipe still settling never changes the side under it (D-11).
  const openSheet = (next: Exclude<View_, null>) => {
    if (scrollTimer.current) clearTimeout(scrollTimer.current);
    if (next.kind !== 'importar') setTab(next.kind === 'ramo' ? 'ramos' : 'insumos');
    setNotice('');
    setOpen(next);
  };

  const handleTabKeyDown = (current: CatalogTab, event: KeyboardEvent) => {
    const next = nextCatalogTab(current, event.key);
    if (!next) return;
    event.preventDefault();
    selectTab(next, true);
  };

  // Any platform: while the finger or the momentum moves the pager, the side follows it once it settles, so an
  // interrupted momentum never leaves the visible side inert (R-01).
  // While an item sheet covers the catalog, the hidden pager may report offset 0 (web resets it under display: none).
  // That is not the florist moving it, so it never changes the side; the return puts the pager back on the active side.
  const handlePagerScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (open !== null || pagerWidth <= 0 || programmaticTarget.current !== null) return;
    if (!bothSides) setBothSides(true);
    const x = event.nativeEvent.contentOffset.x;
    if (scrollTimer.current) clearTimeout(scrollTimer.current);
    scrollTimer.current = setTimeout(() => {
      setTab(catalogPageForOffset(x, pagerWidth));
    }, 100);
  };

  const handlePagerDragStart = () => {
    setBothSides(true);
    if (scrollTimer.current) clearTimeout(scrollTimer.current);
    if (programmaticTimer.current) clearTimeout(programmaticTimer.current);
    programmaticTarget.current = null;
  };

  // A native drag without inertia may have no momentum event. The following scroll events also reconcile a snap.
  const handlePagerEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (open !== null || pagerWidth <= 0) return;
    if (scrollTimer.current) clearTimeout(scrollTimer.current);
    programmaticTarget.current = null;
    setTab(catalogPageForOffset(event.nativeEvent.contentOffset.x, pagerWidth));
  };

  const handleQueryChange = (value: string) => {
    setQuery(value);
    scrollOffsets.current = { ramos: 0, insumos: 0 };
    restoring.current = { ramos: false, insumos: false };
    ramosListRef.current?.scrollToOffset({ offset: 0, animated: false });
    insumosListRef.current?.scrollToOffset({ offset: 0, animated: false });
  };

  const ramos = searchMaterials(models.filter((model) => showHidden || model.active).map((model) => ({ ...model, synonyms: [] })), query)
    .map((entry) => models.find((model) => model.id === entry.id))
    .filter((model): model is ModelRecord => model !== undefined);
  const liveIds = new Set(materials.map((material) => material.id));
  const newIds = (lastLoad?.created ?? []).map((entry) => entry.id).filter((id) => liveIds.has(id));
  const newSet = new Set(newIds);
  const insumos = newFirst(searchMaterials(materials.filter((material) => showHidden || material.active), query), newIds);

  const activeMeta = TABS[activeIndex]!;
  const trimmedQuery = query.trim();

  const renderTools = () => (
    <View style={styles.tools}>
      <Tap
        wide
        instant
        style={styles.toolRow}
        accessibilityLabel="Cargar desde Excel"
        onPress={openImport}
      >
        <Text style={styles.excelText}>Cargar desde Excel</Text>
        <Icon name="chevron" size={16} tint={color.blue} />
      </Tap>
      <View style={styles.toggleWrap}>
        <Toggle compact label="Mostrar lo que no está disponible" value={showHidden} onChange={setShowHidden} />
      </View>
    </View>
  );

  // The message an item screen leaves on return scrolls with the grid, as plain text, so it never shortens the pager
  // with a fixed box (D-07).
  // Only the active side carries it, so the painted, inert side never repeats the message.
  const noticeFor = (side: CatalogTab) => (notice !== '' && side === tab ? (
    <Text style={styles.notice} accessibilityLiveRegion="polite">{notice}</Text>
  ) : null);

  // Over what entered: how many and from where, «Deshacer» beside it, and each row that stayed out with «Agregar».
  // With large text the action goes right under its line, so the line keeps the width (rule 4).
  const stacked = fontScale >= LARGE_TEXT;
  const loadFor = (side: CatalogTab) => {
    if (side !== 'insumos' || side !== tab || !lastLoad || (newIds.length === 0 && lastLoad.skipped.length === 0)) return noticeFor(side);
    return (
      <View style={styles.load}>
        {noticeFor(side)}
        {newIds.length > 0 && (
          <View style={[styles.loadRow, stacked && styles.loadRowStacked]}>
            <Text style={[styles.loadText, stacked && styles.loadTextStacked]} accessibilityLiveRegion="polite">{loadHeadline(newIds.length, lastLoad.sourceLabel)}</Text>
            <TextAction label={undoing ? 'Deshaciendo…' : 'Deshacer'} disabled={undoing}
              accessibilityLabel={`Deshacer la carga de ${lastLoad.sourceLabel}`} onPress={() => void undoLoad()} />
          </View>
        )}
        {lastLoad.skipped.map((entry) => (
          <View key={entry.line} style={[styles.loadRow, stacked && styles.loadRowStacked]}>
            <Text style={[styles.skippedText, stacked && styles.loadTextStacked]}>{skippedLine(entry)}</Text>
            <TextAction label="Agregar" accessibilityLabel={entry.name ? `Agregar ${entry.name}` : `Agregar la fila ${entry.line}`}
              onPress={() => {
                addingSkipped.current = entry.line;
                openSheet({ kind: 'insumo', material: null, name: entry.name ?? '' });
              }} />
          </View>
        ))}
      </View>
    );
  };

  const subScreen = open?.kind === 'ramo'
    ? <RamoScreen key={open.model?.id ?? 'nuevo'} api={api} model={open.model} onDone={finish} onQuote={onQuote} onGuardChange={onGuardChange} />
    : open?.kind === 'insumo'
      ? <InsumoScreen api={api} material={open.material} initialName={open.name} onDone={finish} onGuardChange={onGuardChange} />
      : open?.kind === 'importar'
        ? <ImportScreen api={api} start={open.start} onDone={finish} onGuardChange={onGuardChange} />
        : null;

  return (
    <View style={styles.flex}>
      {subScreen}
      <View
        style={[styles.flex, subScreen !== null && styles.hidden]}
        aria-hidden={subScreen !== null}
        importantForAccessibility={subScreen !== null ? 'no-hide-descendants' : 'auto'}
      >
        <View style={styles.header}>
          <View style={styles.titleRow}>
            <Text maxFontSizeMultiplier={TITLE_MAX_SCALE} style={styles.title} accessibilityRole="header">Catálogo</Text>
            <Tap
              instant
              style={styles.add}
              accessibilityLabel={activeMeta.addLabel}
              onPress={() => openSheet(tab === 'ramos' ? { kind: 'ramo', model: null } : { kind: 'insumo', material: null })}
            >
              <Icon name="plus" size={22} tint={color.ink} />
            </Tap>
          </View>
          <View style={styles.views} accessibilityRole="tablist" accessibilityLabel="Vistas del catálogo">
            {TABS.map((entry) => {
              const selected = tab === entry.id;
              return (
                <View key={entry.id} style={styles.viewTabSlot}>
                  <Tap
                    ref={(node) => { tabRefs.current[entry.id] = node; }}
                    instant
                    accessibilityRole="tab"
                    selected={selected}
                    tabIndex={selected ? 0 : -1}
                    accessibilityLabel={entry.label}
                    onPress={() => selectTab(entry.id)}
                    onKeyDown={(event) => handleTabKeyDown(entry.id, event)}
                    style={styles.viewTab}
                  >
                    <Text style={[styles.viewTabText, selected && styles.viewTabTextActive]}>{entry.label}</Text>
                    <View testID={`catalog-tab-bar-${entry.id}`} style={[styles.viewTabBar, !selected && styles.viewTabBarOff]} aria-hidden />
                  </Tap>
                </View>
              );
            })}
          </View>
          <SearchBox
            compact
            focusFrame
            value={query}
            onChangeText={handleQueryChange}
            placeholder="Ramo, flor o insumo"
            accessibilityLabel="Buscar ramo, flor o insumo"
          />
        </View>

        <View
          style={styles.pagerWrap}
          onLayout={(event) => {
            const width = Math.round(event.nativeEvent.layout.width);
            const height = Math.round(event.nativeEvent.layout.height);
            if (width > 0 && width !== pagerWidth) setPagerWidth(width);
            // Each side keeps the pager's height, so its grid scrolls on its own instead of growing with its cards.
            if (height > 0 && height !== pagerHeight) setPagerHeight(height);
          }}
        >
          <ScrollView
            ref={pagerRef}
            horizontal
            pagingEnabled
            directionalLockEnabled
            nestedScrollEnabled
            showsHorizontalScrollIndicator={false}
            scrollEventThrottle={16}
            onScroll={handlePagerScroll}
            onScrollBeginDrag={handlePagerDragStart}
            onScrollEndDrag={handlePagerEnd}
            onMomentumScrollEnd={handlePagerEnd}
            style={[styles.pager, pagerWebStyle]}
            contentContainerStyle={styles.pagerContent}
          >
            <View
              ref={(node) => { panelRefs.current.ramos = node; }}
              testID="catalog-panel-ramos"
              style={[styles.panel, pagerWidth > 0 ? { width: pagerWidth } : styles.panelFallback, pagerHeight > 0 && { height: pagerHeight }, panelWebStyle]}
              pointerEvents={tab === 'ramos' ? 'auto' : 'none'}
              aria-hidden={Platform.OS === 'web' ? tab !== 'ramos' : undefined}
              importantForAccessibility={tab === 'ramos' ? 'auto' : 'no-hide-descendants'}
            >
              {cardWidth > 0 && (bothSides || tab === 'ramos') && (
                <FlatList
                  ref={ramosListRef}
                  key={`ramos-${columns}`}
                  data={ramos}
                  numColumns={columns}
                  keyExtractor={(item) => item.id}
                  style={[styles.panelList, listWebStyle]}
                  contentContainerStyle={styles.panelContent}
                  columnWrapperStyle={columns > 1 ? styles.gridRow : undefined}
                  initialNumToRender={8}
                  maxToRenderPerBatch={6}
                  windowSize={5}
                  removeClippedSubviews={Platform.OS !== 'web'}
                  keyboardShouldPersistTaps="handled"
                  scrollEventThrottle={32}
                  onScroll={(event) => handleListScroll('ramos', event)}
                  onContentSizeChange={() => { if (restoring.current.ramos) restoreScroll('ramos'); }}
                  renderItem={({ item }) => (
                    <View style={{ width: cardWidth }}>
                      <CatalogRamoCard
                        api={api}
                        model={item}
                        width={cardWidth}
                        price={basePriceOf(item, materials, catalog.factors)}
                        detail={recipeSummary(item, materials)}
                        onPress={() => openSheet({ kind: 'ramo', model: item })}
                      />
                    </View>
                  )}
                  ListEmptyComponent={
                    trimmedQuery !== ''
                      ? <Text style={styles.empty}>Sin coincidencias en Ramos.</Text>
                      : withoutAccount && onOpenAccount
                        ? (
                          <Empty title={NO_ACCOUNT_TITLE} art="rose">
                            <View style={styles.noAccountActions}>
                              <Button label="Entrar con mi cuenta" variant="filled" onPress={onOpenAccount} />
                              {/* P-53, remate de §2.7 (Fable): segunda acción junto a un lleno, secundario con raya. */}
                              <Button label="Empezar uno aquí" variant="ruled" onPress={() => openSheet({ kind: 'ramo', model: null })} />
                            </View>
                          </Empty>
                        )
                        : <Empty title="Aún no hay ramos" art="rose" />
                  }
                  ListHeaderComponent={noticeFor('ramos')}
                  ListFooterComponent={renderTools}
                />
              )}
            </View>

            <View
              ref={(node) => { panelRefs.current.insumos = node; }}
              testID="catalog-panel-insumos"
              style={[styles.panel, pagerWidth > 0 ? { width: pagerWidth } : styles.panelFallback, pagerHeight > 0 && { height: pagerHeight }, panelWebStyle]}
              pointerEvents={tab === 'insumos' ? 'auto' : 'none'}
              aria-hidden={Platform.OS === 'web' ? tab !== 'insumos' : undefined}
              importantForAccessibility={tab === 'insumos' ? 'auto' : 'no-hide-descendants'}
            >
              {cardWidth > 0 && (bothSides || tab === 'insumos') && (
                <FlatList
                  ref={insumosListRef}
                  key={`insumos-${columns}`}
                  data={insumos}
                  numColumns={columns}
                  keyExtractor={(item) => item.id}
                  style={[styles.panelList, listWebStyle]}
                  contentContainerStyle={styles.panelContent}
                  columnWrapperStyle={columns > 1 ? styles.gridRow : undefined}
                  initialNumToRender={8}
                  maxToRenderPerBatch={6}
                  windowSize={5}
                  removeClippedSubviews={Platform.OS !== 'web'}
                  keyboardShouldPersistTaps="handled"
                  scrollEventThrottle={32}
                  onScroll={(event) => handleListScroll('insumos', event)}
                  onContentSizeChange={() => { if (restoring.current.insumos) restoreScroll('insumos'); }}
                  renderItem={({ item }) => (
                    <View style={{ width: cardWidth }}>
                      <InsumoCard
                        api={api}
                        material={item}
                        fresh={newSet.has(item.id)}
                        width={cardWidth}
                        onPress={() => openSheet({ kind: 'insumo', material: item })}
                      />
                    </View>
                  )}
                  ListEmptyComponent={
                    trimmedQuery !== ''
                      ? <Text style={styles.empty}>Sin coincidencias en Insumos.</Text>
                      : <Empty title="Tu catálogo está vacío" art="cream" />
                  }
                  ListHeaderComponent={loadFor('insumos')}
                  ListFooterComponent={renderTools}
                />
              )}
            </View>
          </ScrollView>
        </View>

        <View testID="catalog-dots" style={styles.dots} aria-hidden importantForAccessibility="no-hide-descendants">
          <View style={[styles.dot, tab === 'ramos' && styles.dotActive]} />
          <View style={[styles.dot, tab === 'insumos' && styles.dotActive]} />
        </View>
      </View>
    </View>
  );
}

/** The Catálogo B bouquet card; the «Desde un ramo» picker of Cotizar uses it too (#204, alternative B). */
export function CatalogRamoCard({ api, model, price, detail, onPress, width }: {
  api: SessionApi; model: ModelRecord; price: number | null; detail: string; onPress: () => void; width: number;
}) {
  const { uri, pending } = useImageSource(api, model.photoKey);
  const photoHeight = Math.round(width * 1.1);
  const spoken = `${model.name}${price !== null ? `, ${formatMoney(price)}` : ', Revisa la receta'}${!model.active ? ', No se ofrece' : ''}`;
  return (
    <Tap onPress={() => { playSound('petalo'); onPress(); }} accessibilityLabel={spoken} style={styles.card}>
      <Photo uri={uri} pending={pending} fallback={bouquetFor(model.id)} height={photoHeight} style={styles.cardPhoto} />
      <Text style={styles.cardName}>{keepTogether(model.name)}</Text>
      <Text style={styles.cardNote}>
        {price !== null ? (
          <>
            <Text style={styles.cardPrice}>{formatMoney(price)}</Text>
            {detail !== '' ? ` · ${detail}` : ''}
          </>
        ) : (
          <Text style={styles.cardWarning}>Revisa la receta</Text>
        )}
        {!model.active ? ' · No se ofrece' : ''}
      </Text>
    </Tap>
  );
}

function InsumoCard({ api, material, onPress, width, fresh = false }: {
  api: SessionApi; material: MaterialRecord; onPress: () => void; width: number; fresh?: boolean;
}) {
  const { uri, pending } = useImageSource(api, material.photoKey);
  const photoHeight = Math.round(width * 1.1);
  const hasPrice = hasPackagePrice(material);
  const detail = insumoDetail(material);
  const spoken = `${material.name}${fresh ? ', Nuevo' : ''}${hasPrice ? `, ${formatMoney(material.packagePriceCents)}` : ', Falta precio'}${!material.active ? ', No disponible' : ''}`;
  return (
    <Tap onPress={onPress} accessibilityLabel={spoken} style={styles.card}>
      <Photo uri={uri} pending={pending} fallback={{ material: material.kind }} height={photoHeight} style={styles.cardPhoto} />
      <Text style={styles.cardName}>{material.name}</Text>
      <Text style={styles.cardNote}>
        {fresh && <Text style={styles.cardNew}>{'Nuevo · '}</Text>}
        {hasPrice ? (
          <>
            <Text style={styles.cardPrice}>{formatMoney(material.packagePriceCents)}</Text>
            {keepTogether(` · ${detail}`)}
          </>
        ) : (
          <Text style={styles.cardWarning}>Falta precio</Text>
        )}
        {!material.active ? ' · No disponible' : ''}
      </Text>
    </Tap>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: color.cream },
  hidden: { display: 'none' },
  header: { paddingHorizontal: space.xl, paddingTop: space.sm, paddingBottom: 14 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm, marginBottom: 2 },
  // The title grows at most to 1.3×, like every screen title, so at 200 % text it stays on one line beside «+» even at
  // 320 px (#190, #256); it still wraps inside its own space and never pushes «+» out (D-04).
  title: { ...displayTitle, flex: 1, flexShrink: 1, minWidth: 0, minHeight: TARGET, textAlignVertical: 'center' },
  add: { width: TARGET, height: TARGET, flexShrink: 0, alignItems: 'center', justifyContent: 'center' },
  views: { flexDirection: 'row', marginBottom: space.sm },
  viewTabSlot: { flex: 1 },
  // The bar sits in the flow under the label (same 5 px gap and 7 px bottom as the approved tab), so a larger text
  // grows the tab instead of drawing the bar over the word (D-04).
  viewTab: { minHeight: TARGET, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 7 },
  viewTabText: { fontFamily: fontAssets.sans, fontSize: scalableSize(14), lineHeight: scalableSize(20), color: color.muted, textAlign: 'center' },
  viewTabTextActive: { fontFamily: fontAssets.sansBold, color: color.ink },
  viewTabBar: { marginTop: 5, width: 28, height: 2, borderRadius: 1, backgroundColor: color.ink },
  viewTabBarOff: { opacity: 0 },
  notice: { marginBottom: space.sm, fontFamily: fontAssets.sans, fontSize: scalableSize(14), lineHeight: scalableSize(20), color: color.sageText },
  pagerWrap: { flex: 1 },
  pager: { flex: 1 },
  pagerContent: { flexGrow: 1 },
  panel: { flexGrow: 0, flexShrink: 0 },
  panelFallback: { width: '100%' },
  panelList: { flex: 1 },
  panelContent: { paddingHorizontal: space.xl, paddingBottom: space.md, gap: space.lg },
  gridRow: { gap: space.md, alignItems: 'flex-start' },
  card: { alignSelf: 'stretch' },
  cardPhoto: { borderRadius: radius.lg },
  cardName: { marginTop: 5, fontFamily: fontAssets.serif, fontSize: scalableSize(17), lineHeight: scalableSize(21), color: color.ink },
  cardNote: { marginTop: 2, fontFamily: fontAssets.sans, fontSize: scalableSize(12), lineHeight: scalableSize(17), color: color.muted },
  cardPrice: { fontFamily: fontAssets.serif, fontSize: scalableSize(16), lineHeight: scalableSize(20), color: color.ink },
  cardWarning: { fontFamily: fontAssets.sansSemibold, color: color.danger },
  cardNew: { fontFamily: fontAssets.sans, color: color.ink },
  load: { marginBottom: space.sm, gap: space.xs },
  // The action stays beside its line, at the right; with large text the line keeps the width and the action goes
  // right under it, still next to what it moves (rule 4).
  loadRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  loadRowStacked: { flexDirection: 'column', alignItems: 'flex-start', gap: 0 },
  loadText: { flex: 1, minWidth: 0, fontFamily: fontAssets.sans, fontSize: scalableSize(15), lineHeight: scalableSize(22), color: color.ink },
  loadTextStacked: { flex: 0, alignSelf: 'stretch' },
  skippedText: { flex: 1, minWidth: 0, fontFamily: fontAssets.sans, fontSize: scalableSize(13), lineHeight: scalableSize(19), color: color.text },
  noAccountActions: { alignItems: 'center', gap: space.sm, marginTop: space.sm },
  empty: { marginVertical: space.xl, fontFamily: fontAssets.sans, fontSize: scalableSize(14), lineHeight: scalableSize(20), color: color.muted },
  tools: { marginTop: space.lg, borderTopWidth: 1, borderTopColor: color.line },
  toolRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: TARGET, gap: space.sm },
  excelText: { fontFamily: fontAssets.sansSemibold, fontSize: scalableSize(14), lineHeight: scalableSize(20), color: color.blue },
  toggleWrap: { paddingTop: space.xs, paddingBottom: 2 },
  dots: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm, minHeight: 21 },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: color.muted },
  dotActive: { width: 7, height: 7, borderRadius: 4, backgroundColor: color.ink },
});
