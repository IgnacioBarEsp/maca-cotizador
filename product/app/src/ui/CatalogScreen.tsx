// «Catálogo» (alternativa B, ronda 4, #120): pestañas accesibles «Ramos» e «Insumos» arriba, buscador compartido,
// cuadrícula fotográfica de columnas parejas en ambos lados con desplazamiento vertical independiente, «+» directo
// para el lado activo, «Cargar desde Excel» y disponibilidad al final, y dos puntos indicadores al pie.
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import {
  FlatList, Platform, ScrollView, StyleSheet, Text, View,
  type NativeScrollEvent, type NativeSyntheticEvent, type ViewStyle,
} from 'react-native';
import { searchMaterials } from '../../../shared/src/domain/catalog';
import { formatMoney } from '../catalog/format';
import type { MaterialRecord, ModelRecord } from '../catalog/repository';
import type { SessionApi } from '../shell/useSession';
import { Icon, bouquetFor } from './art';
import { ImportScreen } from './ImportScreen';
import { InsumoScreen } from './InsumoScreen';
import { Notice, Photo, SearchBox, Tap, Toggle, useGridWidth, useReducedMotion } from './kit';
import { basePriceOf, recipeSummary, unitWord } from './labels';
import { RamoScreen } from './RamoScreen';
import { TARGET, color, fontAssets, radius, space, type } from './theme';
import { useImage } from './useImage';

export type CatalogTab = 'ramos' | 'insumos';
type View_ = null | { kind: 'ramo'; model: ModelRecord | null } | { kind: 'insumo'; material: MaterialRecord | null } | { kind: 'importar' };

const TABS: readonly { id: CatalogTab; label: string; addLabel: string }[] = [
  { id: 'ramos', label: 'Ramos', addLabel: 'Agregar un ramo' },
  { id: 'insumos', label: 'Insumos', addLabel: 'Agregar flor o insumo' },
];

export function catalogColumns(width: number): number {
  if (width >= 900) return 4;
  if (width >= 600) return 3;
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
  const unit = material.unitsPerPackage === 1
    ? `por ${material.recipeUnit}`
    : `paquete de ${material.unitsPerPackage} ${unitWord(material.recipeUnit, material.unitsPerPackage)}`;
  return `${unit}${material.applyFactor ? '' : ' · a su precio'}`;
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

export function CatalogScreen({ api, header, onQuote }: { api: SessionApi; header: ReactNode; onQuote: (model: ModelRecord) => void }) {
  const [tab, setTab] = useState<CatalogTab>('ramos');
  const [open, setOpen] = useState<View_>(null);
  const [query, setQuery] = useState('');
  const [showHidden, setShowHidden] = useState(false);
  const [notice, setNotice] = useState('');
  const [pagerWidth, setPagerWidth] = useState(0);
  const reduced = useReducedMotion();

  const pagerRef = useRef<ScrollView>(null);
  const ramosListRef = useRef<FlatList<ModelRecord>>(null);
  const insumosListRef = useRef<FlatList<MaterialRecord>>(null);
  const tabRefs = useRef<Record<CatalogTab, View | null>>({ ramos: null, insumos: null });
  const scrollOffsets = useRef<Record<CatalogTab, number>>({ ramos: 0, insumos: 0 });
  const scrollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const programmaticTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const programmaticTarget = useRef<CatalogTab | null>(null);

  const catalog = api.catalog;
  const models = useMemo(() => catalog?.models ?? [], [catalog]);
  const materials = useMemo(() => catalog?.materials ?? [], [catalog]);

  const activeIndex = tab === 'ramos' ? 0 : 1;
  const columns = catalogColumns(pagerWidth);
  const innerWidth = Math.max(0, pagerWidth - space.xl * 2);
  const cardWidth = catalogCardWidth(innerWidth, columns);

  useEffect(() => () => {
    if (scrollTimer.current) clearTimeout(scrollTimer.current);
    if (programmaticTimer.current) clearTimeout(programmaticTimer.current);
  }, []);

  useEffect(() => {
    if (pagerWidth <= 0 || open !== null) return;
    pagerRef.current?.scrollTo({ x: activeIndex * pagerWidth, animated: false });
  }, [pagerWidth, open]);

  useEffect(() => {
    if (open !== null) return;
    const frame = requestAnimationFrame(() => {
      if (pagerWidth > 0) pagerRef.current?.scrollTo({ x: activeIndex * pagerWidth, animated: false });
      ramosListRef.current?.scrollToOffset({ offset: scrollOffsets.current.ramos, animated: false });
      insumosListRef.current?.scrollToOffset({ offset: scrollOffsets.current.insumos, animated: false });
    });
    return () => cancelAnimationFrame(frame);
  }, [open]);

  if (!catalog) return null;

  const finish = (text: string) => {
    setNotice(text);
    setOpen(null);
  };

  const selectTab = (next: CatalogTab, focusTab = false) => {
    if (scrollTimer.current) clearTimeout(scrollTimer.current);
    if (programmaticTimer.current) clearTimeout(programmaticTimer.current);
    programmaticTarget.current = next;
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

  const handleTabKeyDown = (current: CatalogTab, event: KeyboardEvent) => {
    const next = nextCatalogTab(current, event.key);
    if (!next) return;
    event.preventDefault();
    selectTab(next, true);
  };

  const handlePagerScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (Platform.OS !== 'web' || pagerWidth <= 0 || programmaticTarget.current !== null) return;
    const x = event.nativeEvent.contentOffset.x;
    if (scrollTimer.current) clearTimeout(scrollTimer.current);
    scrollTimer.current = setTimeout(() => {
      setTab(catalogPageForOffset(x, pagerWidth));
    }, 100);
  };

  const handlePagerEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (pagerWidth <= 0) return;
    programmaticTarget.current = null;
    setTab(catalogPageForOffset(event.nativeEvent.contentOffset.x, pagerWidth));
  };

  const handleQueryChange = (value: string) => {
    setQuery(value);
    scrollOffsets.current = { ramos: 0, insumos: 0 };
    ramosListRef.current?.scrollToOffset({ offset: 0, animated: false });
    insumosListRef.current?.scrollToOffset({ offset: 0, animated: false });
  };

  const ramos = searchMaterials(models.filter((model) => showHidden || model.active).map((model) => ({ ...model, synonyms: [] })), query)
    .map((entry) => models.find((model) => model.id === entry.id))
    .filter((model): model is ModelRecord => model !== undefined);
  const insumos = searchMaterials(materials.filter((material) => showHidden || material.active), query);

  const activeMeta = TABS[activeIndex]!;
  const trimmedQuery = query.trim();

  const renderTools = () => (
    <View style={styles.tools}>
      <Tap
        wide
        instant
        style={styles.toolRow}
        accessibilityLabel="Cargar desde Excel"
        onPress={() => { setNotice(''); setOpen({ kind: 'importar' }); }}
      >
        <Text style={styles.excelText}>Cargar desde Excel</Text>
        <Icon name="chevron" size={16} tint={color.blue} />
      </Tap>
      <View style={styles.toolDivider} />
      <View style={styles.toggleWrap}>
        <Toggle label="Mostrar lo que no está disponible" value={showHidden} onChange={setShowHidden} />
      </View>
    </View>
  );

  const subScreen = open?.kind === 'ramo'
    ? <RamoScreen api={api} model={open.model} onDone={finish} onQuote={onQuote} />
    : open?.kind === 'insumo'
      ? <InsumoScreen api={api} material={open.material} onDone={finish} />
      : open?.kind === 'importar'
        ? <ImportScreen api={api} onDone={finish} />
        : null;

  return (
    <View style={styles.flex}>
      {subScreen}
      <View
        style={[styles.flex, subScreen !== null && styles.hidden]}
        aria-hidden={subScreen !== null}
        importantForAccessibility={subScreen !== null ? 'no-hide-descendants' : 'auto'}
      >
        {header}
        <View style={styles.header}>
          <View style={styles.titleRow}>
            <Text style={styles.title} accessibilityRole="header">Catálogo</Text>
            <Tap
              instant
              style={styles.add}
              accessibilityLabel={activeMeta.addLabel}
              onPress={() => {
                setNotice('');
                setOpen(tab === 'ramos' ? { kind: 'ramo', model: null } : { kind: 'insumo', material: null });
              }}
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
                    {selected && <View style={styles.viewTabBar} aria-hidden />}
                  </Tap>
                </View>
              );
            })}
          </View>
          <SearchBox
            value={query}
            onChangeText={handleQueryChange}
            placeholder="Ramo, flor o insumo"
            accessibilityLabel="Buscar ramo, flor o insumo"
          />
          {notice !== '' && (
            <View style={styles.noticeWrap}>
              <Notice tone="ok">{notice}</Notice>
            </View>
          )}
        </View>

        <View
          style={styles.pagerWrap}
          onLayout={(event) => {
            const width = Math.round(event.nativeEvent.layout.width);
            if (width > 0 && width !== pagerWidth) setPagerWidth(width);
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
            onMomentumScrollEnd={handlePagerEnd}
            style={[styles.pager, pagerWebStyle]}
            contentContainerStyle={styles.pagerContent}
          >
            <View
              testID="catalog-panel-ramos"
              style={[styles.panel, pagerWidth > 0 ? { width: pagerWidth } : styles.panelFallback, panelWebStyle]}
              pointerEvents={tab === 'ramos' ? 'auto' : 'none'}
              aria-hidden={Platform.OS === 'web' ? tab !== 'ramos' : undefined}
              importantForAccessibility={tab === 'ramos' ? 'auto' : 'no-hide-descendants'}
            >
              {cardWidth > 0 && (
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
                  onScroll={(event) => { scrollOffsets.current.ramos = event.nativeEvent.contentOffset.y; }}
                  renderItem={({ item }) => (
                    <View style={{ width: cardWidth }}>
                      <RamoCard
                        api={api}
                        model={item}
                        width={cardWidth}
                        price={basePriceOf(item, materials, catalog.factors)}
                        detail={recipeSummary(item, materials)}
                        onPress={() => { setNotice(''); setOpen({ kind: 'ramo', model: item }); }}
                      />
                    </View>
                  )}
                  ListEmptyComponent={
                    <Text style={styles.empty}>
                      {trimmedQuery !== '' ? 'Sin coincidencias en Ramos.' : 'Aún no hay ramos.'}
                    </Text>
                  }
                  ListFooterComponent={renderTools}
                />
              )}
            </View>

            <View
              testID="catalog-panel-insumos"
              style={[styles.panel, pagerWidth > 0 ? { width: pagerWidth } : styles.panelFallback, panelWebStyle]}
              pointerEvents={tab === 'insumos' ? 'auto' : 'none'}
              aria-hidden={Platform.OS === 'web' ? tab !== 'insumos' : undefined}
              importantForAccessibility={tab === 'insumos' ? 'auto' : 'no-hide-descendants'}
            >
              {cardWidth > 0 && (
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
                  onScroll={(event) => { scrollOffsets.current.insumos = event.nativeEvent.contentOffset.y; }}
                  renderItem={({ item }) => (
                    <View style={{ width: cardWidth }}>
                      <InsumoCard
                        api={api}
                        material={item}
                        width={cardWidth}
                        onPress={() => { setNotice(''); setOpen({ kind: 'insumo', material: item }); }}
                      />
                    </View>
                  )}
                  ListEmptyComponent={
                    <Text style={styles.empty}>
                      {trimmedQuery !== '' ? 'Sin coincidencias en Insumos.' : 'Aún no hay insumos.'}
                    </Text>
                  }
                  ListFooterComponent={renderTools}
                />
              )}
            </View>
          </ScrollView>
        </View>

        <View style={styles.dots} aria-hidden importantForAccessibility="no-hide-descendants">
          <View style={[styles.dot, tab === 'ramos' && styles.dotActive]} />
          <View style={[styles.dot, tab === 'insumos' && styles.dotActive]} />
        </View>
      </View>
    </View>
  );
}

export function RamoCard({ api, model, price, detail, onPress, width }: {
  api: SessionApi; model: ModelRecord; price: number | null; detail: string; onPress: () => void; width?: number;
}) {
  const uri = useImage(api, model.photoKey);
  const gridWidth = useGridWidth();
  const cardWidth = width ?? gridWidth;
  const photoHeight = cardWidth > 0 ? Math.round(cardWidth * 1.1) : 150;
  const spoken = `${model.name}${price !== null ? `, ${formatMoney(price)}` : ', Revisa la receta'}${!model.active ? ', No se ofrece' : ''}`;
  return (
    <Tap onPress={onPress} accessibilityLabel={spoken} style={styles.card}>
      <Photo uri={uri} fallback={bouquetFor(model.id)} height={photoHeight} style={styles.cardPhoto} />
      <Text style={styles.cardName}>{model.name}</Text>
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

export function InsumoCard({ api, material, onPress, width }: {
  api: SessionApi; material: MaterialRecord; onPress: () => void; width?: number;
}) {
  const uri = useImage(api, material.photoKey);
  const gridWidth = useGridWidth();
  const cardWidth = width ?? gridWidth;
  const photoHeight = cardWidth > 0 ? Math.round(cardWidth * 1.1) : 150;
  const hasPrice = material.packagePriceCents > 0;
  const detail = insumoDetail(material);
  const spoken = `${material.name}${hasPrice ? `, ${formatMoney(material.packagePriceCents)}` : ', Falta precio'}${!material.active ? ', No disponible' : ''}`;
  return (
    <Tap onPress={onPress} accessibilityLabel={spoken} style={styles.card}>
      <Photo uri={uri} fallback={bouquetFor(material.id)} height={photoHeight} style={styles.cardPhoto} />
      <Text style={styles.cardName}>{material.name}</Text>
      <Text style={styles.cardNote}>
        {hasPrice ? (
          <>
            <Text style={styles.cardPrice}>{formatMoney(material.packagePriceCents)}</Text>
            {` · ${detail}`}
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
  header: { paddingHorizontal: space.xl, paddingTop: space.xl, paddingBottom: 14 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm, marginBottom: 2 },
  title: { ...type.display, minHeight: TARGET, textAlignVertical: 'center' },
  add: { width: TARGET, height: TARGET, alignItems: 'center', justifyContent: 'center' },
  views: { flexDirection: 'row', marginBottom: space.sm },
  viewTabSlot: { flex: 1 },
  viewTab: { minHeight: TARGET, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  viewTabText: { fontFamily: fontAssets.sans, fontSize: 14, lineHeight: 20, color: color.muted },
  viewTabTextActive: { fontFamily: fontAssets.sansBold, color: color.ink },
  viewTabBar: { position: 'absolute', bottom: 7, width: 28, height: 2, borderRadius: 1, backgroundColor: color.ink },
  noticeWrap: { marginTop: space.sm },
  pagerWrap: { flex: 1 },
  pager: { flex: 1 },
  pagerContent: { flexGrow: 1 },
  panel: { flex: 1 },
  panelFallback: { width: '100%' },
  panelList: { flex: 1 },
  panelContent: { paddingHorizontal: space.xl, paddingBottom: space.md, gap: space.lg },
  gridRow: { gap: space.md, alignItems: 'flex-start' },
  card: { alignSelf: 'stretch' },
  cardPhoto: { borderRadius: radius.lg },
  cardName: { marginTop: 5, fontFamily: fontAssets.serif, fontSize: 17, lineHeight: 21, color: color.ink },
  cardNote: { marginTop: 2, fontFamily: fontAssets.sans, fontSize: 12, lineHeight: 17, color: color.muted },
  cardPrice: { fontFamily: fontAssets.serif, fontSize: 16, lineHeight: 20, color: color.ink },
  cardWarning: { fontFamily: fontAssets.sansSemibold, color: color.danger },
  empty: { marginVertical: space.xl, fontFamily: fontAssets.sans, fontSize: 14, lineHeight: 20, color: color.muted },
  tools: { marginTop: space.lg, borderTopWidth: 1, borderTopColor: color.line },
  toolRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: TARGET, gap: space.sm },
  toolDivider: { borderTopWidth: 1, borderTopColor: color.line },
  excelText: { fontFamily: fontAssets.sansSemibold, fontSize: 14, lineHeight: 20, color: color.blue },
  toggleWrap: { paddingVertical: 2 },
  dots: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm, minHeight: 21 },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: color.muted },
  dotActive: { width: 7, height: 7, borderRadius: 4, backgroundColor: color.ink },
});
