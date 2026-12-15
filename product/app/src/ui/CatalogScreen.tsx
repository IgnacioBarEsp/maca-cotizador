// «Catálogo» (lote 5, P-54; prototipos p6-catalogo y p6-insumos con el veredicto de los lotes 5 y 6): Ramos e Insumos
// sobre el sistema base. Pestañas accesibles arriba, el buscador compartido y un pager que se desliza entre los dos lados
// con desplazamiento vertical propio (#120, R-01 a R-15). Ramos es una rejilla de tarjetas con foto 4:5 y «Desde $X»
// cuando hay varios tamaños, «Archivados (N)» al final con su hoja y «Restaurar», y el aviso «Deshacer» de 5 s al
// archivar. Insumos son filas de dos renglones con el precio por pieza a la derecha; el alta y la edición abren su hoja.
// «+ Ramo» o «+ Insumo» flota abajo y la lista deja aire para que no tape la última fila.
// P-04 A (#245): «Cargar desde Excel» abre el selector del sistema; lo que entra vuelve primero en Insumos, marcado
// «Nuevo», con «Deshacer» y «Agregar» para cada fila que quedó fuera, hasta salir de Catálogo o la siguiente carga.
// Día queda fijo hasta el lote 7 (`EDITOR_SCHEME`): Noche solo existe con `?tema=noche` en una exportación de QA.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import {
  FlatList, Platform, ScrollView, StyleSheet, Text, View,
  type NativeScrollEvent, type NativeSyntheticEvent, type ViewStyle,
} from 'react-native';
import { Plus } from 'lucide-react-native';
import { searchMaterials } from '../../../shared/src/domain/catalog';
import { setActive, undoImport, type MaterialRecord, type ModelRecord } from '../catalog/repository';
import { playSound } from '../platform/sounds';
import type { SessionApi } from '../shell/useSession';
import { loadHeadline, newFirst, skippedLine, undoNotice } from './catalogLoad';
import { archivedLabel, archivedModels, catalogCardWidth, catalogColumns, catalogPageForOffset, nextCatalogTab, type CatalogTab, archiveToast, insumoRow, ramoPriceLine, ramoPrices, ramoSpoken, restoreToast, searchEmptyLine } from './catalogView';
import { ImportScreen, pickSheetFile, releaseOnReturn, type ImportStart, type SheetLoad } from './ImportScreen';
import { InsumoScreen } from './InsumoScreen';
import { EDITOR_SCHEME } from './quoteScheme';
import { RamoScreen } from './RamoScreen';
import { SystemSheet } from './system/BottomSheet';
import { SystemButton } from './system/Button';
import { EmptyState } from './system/EmptyState';
import { Fab } from './system/Fab';
import { ListRow } from './system/ListRow';
import { Notice } from './system/Notice';
import { PhotoCard } from './system/PhotoCard';
import { SearchCreateRow, SystemSearch } from './system/SearchField';
import { SkeletonRows } from './system/Skeleton';
import { SystemSwitch } from './system/Switch';
import { SystemProvider, useSystem } from './system/SystemProvider';
import { Tabs } from './system/Tabs';
import { ToastProvider, useToast } from './system/Toast';
import { heights, spacing } from './system/tokens';
import { TITLE_MAX_SCALE, useTextScale } from './textScale';
import { useImageSource } from './useImage';

export { catalogCardWidth, catalogColumns, catalogPageForOffset, hasPackagePrice, insumoDetail, nextCatalogTab, type CatalogTab } from './catalogView';

const HIDDEN_SIDE_DELAY_MS = 400;
/** Tiempo para que el catálogo refleje lo que la ficha del ramo acaba de escribir antes de dejar de mirarlo. */
const ARCHIVE_WATCH_MS = 1500;
type View_ = null | { kind: 'ramo'; model: ModelRecord | null; name?: string } | { kind: 'importar'; start: ImportStart };
type InsumoOpen = { material: MaterialRecord | null; name: string; key: number };

const TABS: readonly { id: CatalogTab; label: string; addLabel: string; fab: string }[] = [
  { id: 'ramos', label: 'Ramos', addLabel: 'Agregar un ramo', fab: 'Ramo' },
  { id: 'insumos', label: 'Insumos', addLabel: 'Agregar flor o insumo', fab: 'Insumo' },
];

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

type Props = {
  api: SessionApi; onQuote: (model: ModelRecord) => void; onGuardChange?: (guard: null | ((onLeave?: () => void) => boolean)) => void;
  /** P-31 B: without an account the empty catalog says where the workshop's one lives and opens Ajustes › Cuenta. */
  onOpenAccount?: () => void;
};

/** El control con el foco al abrir una hoja, para devolvérselo cuando la hoja se va (web). */
function activeControl(): { focus?: () => void } | null {
  return Platform.OS === 'web' && typeof document !== 'undefined' ? (document.activeElement as { focus?: () => void } | null) : null;
}

export function CatalogScreen(props: Props) {
  return (
    <SystemProvider scheme={EDITOR_SCHEME}>
      <CatalogPage><Catalog {...props} /></CatalogPage>
    </SystemProvider>
  );
}

function CatalogPage({ children }: { children: ReactNode }) {
  const { c } = useSystem();
  return <View style={[styles.flex, { backgroundColor: c.bg }]}><ToastProvider>{children}</ToastProvider></View>;
}

function Catalog({ api, onQuote, onGuardChange, onOpenAccount }: Props) {
  const { c, t, reduced } = useSystem();
  const toast = useToast();
  const withoutAccount = api.session !== null && !api.session.linkedCode;
  const [tab, setTab] = useState<CatalogTab>('ramos');
  const [open, setOpen] = useState<View_>(null);
  const [insumo, setInsumo] = useState<InsumoOpen | null>(null);
  const [insumoShown, setInsumoShown] = useState(false);
  const [archivedShown, setArchivedShown] = useState(false);
  const [query, setQuery] = useState('');
  const [showHidden, setShowHidden] = useState(false);
  const [notice, setNotice] = useState('');
  // The last sheet load: its new supplies go first marked «Nuevo», with «Deshacer» and the rows that stayed out. It
  // lives while Catálogo is open (leaving the tab unmounts it) and the next load replaces it (P-04, #245).
  const [lastLoad, setLastLoad] = useState<SheetLoad | null>(null);
  const [undoing, setUndoing] = useState(false);
  // El ramo que la ficha acaba de cerrar: si quedó archivado, el aviso con «Deshacer» de 5 s (E7).
  const [archiveWatch, setArchiveWatch] = useState<{ id: string; name: string } | null>(null);
  const insumoKey = useRef(0);
  const opener = useRef<{ focus?: () => void } | null>(null);
  const refocus = useRef<{ focus?: () => void } | null>(null);
  const picking = useRef(false);
  const pickerRelease = useRef<(() => void) | null>(null);
  const addingSkipped = useRef<number | null>(null);
  const [pagerWidth, setPagerWidth] = useState(0);
  const [pagerHeight, setPagerHeight] = useState(0);
  // Opening Catálogo prepares only the visible side's photos; the hidden side's list mounts a moment later, or as soon
  // as the person swipes or picks it (R-06: both grids at once cost an ~80 ms frame on the Galaxy S21).
  const [bothSides, setBothSides] = useState(false);
  const fontScale = useTextScale();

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
  const innerWidth = Math.max(0, pagerWidth - spacing.page * 2);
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

  // Un ramo archivado desde su ficha avisa al volver, con «Deshacer» 5 s (E7). La ficha solo devuelve un texto, así que
  // Catálogo mira el ramo un momento: si ya no se ofrece, el aviso reemplaza la línea de la ficha.
  useEffect(() => {
    if (!archiveWatch) return;
    const model = models.find((entry) => entry.id === archiveWatch.id);
    if (model && !model.active) {
      const { id } = archiveWatch;
      setArchiveWatch(null);
      setNotice('');
      toast.show({ text: archiveToast(archiveWatch.name), onUndo: () => { void api.change((deps) => setActive(deps, 'model', id, true)); } });
      return;
    }
    const timer = setTimeout(() => setArchiveWatch(null), ARCHIVE_WATCH_MS);
    return () => clearTimeout(timer);
  }, [archiveWatch, models]);

  function restoreScroll(side: CatalogTab) {
    const list = side === 'ramos' ? ramosListRef.current : insumosListRef.current;
    list?.scrollToOffset({ offset: scrollOffsets.current[side], animated: false });
  }

  // Returning from an item, or crossing 600/900 px (which remounts the grid with new columns), restores each side's
  // own vertical position. A list that has not measured its rows by the next frame clamps the offset, so for a second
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

  // A hidden list, or one still measuring, clamps the offset: that scroll is not the person moving the list, so it
  // never overwrites the saved position. Any other movement is the person's and ends the retries.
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

  const header = (
    <View style={styles.header}>
      <Text maxFontSizeMultiplier={TITLE_MAX_SCALE} style={[t.screenTitle, styles.title, { color: c.ink }]} accessibilityRole="header">Catálogo</Text>
    </View>
  );

  if (!catalog) {
    return (
      <View style={styles.flex}>
        {header}
        <View style={styles.loading}><SkeletonRows count={4} kind="tarjeta" active /></View>
      </View>
    );
  }

  const finish = (text: string, load?: SheetLoad) => {
    const skippedLineAdded = addingSkipped.current;
    addingSkipped.current = null;
    if (open?.kind === 'ramo' && open.model?.active) setArchiveWatch({ id: open.model.id, name: open.model.name });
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
    setInsumoShown(false);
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

  // Opening a screen settles the side it belongs to, so a swipe still settling never changes the side under it (D-11).
  const openSheet = (next: Exclude<View_, null>) => {
    if (scrollTimer.current) clearTimeout(scrollTimer.current);
    if (next.kind === 'ramo') setTab('ramos');
    setNotice('');
    setOpen(next);
  };

  // El insumo es una hoja sobre Catálogo: se recuerda quién la abrió para devolverle el foco cuando se va.
  const openInsumo = (material: MaterialRecord | null, name = '') => {
    if (scrollTimer.current) clearTimeout(scrollTimer.current);
    opener.current = activeControl();
    setTab('insumos');
    setNotice('');
    insumoKey.current += 1;
    setInsumo({ material, name, key: insumoKey.current });
    setInsumoShown(true);
  };
  // La hoja del insumo puede cerrar con su confirmación todavía saliendo: el foco vuelve a quien la abrió después de que
  // las dos ventanas se desmontaron y devolvieron el suyo (ver el efecto de `refocus`).
  const insumoGone = () => {
    refocus.current = opener.current;
    opener.current = null;
    setInsumo(null);
  };
  useEffect(() => {
    if (insumo !== null || !refocus.current) return;
    const target = refocus.current;
    refocus.current = null;
    target.focus?.();
  }, [insumo]);

  const openArchived = () => {
    opener.current = activeControl();
    setArchivedShown(true);
  };
  const restore = async (model: ModelRecord) => {
    const ok = await api.change((deps) => setActive(deps, 'model', model.id, true).then(() => true));
    if (!ok) return;
    toast.show({ text: restoreToast(model.name) });
    if (archived.length <= 1) setArchivedShown(false);
  };

  const handleTabKeyDown = (current: CatalogTab, event: KeyboardEvent) => {
    const next = nextCatalogTab(current, event.key);
    if (!next) return;
    event.preventDefault();
    selectTab(next, true);
  };

  // Any platform: while the finger or the momentum moves the pager, the side follows it once it settles, so an
  // interrupted momentum never leaves the visible side inert (R-01).
  // While an item screen covers the catalog, the hidden pager may report offset 0 (web resets it under display: none).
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

  const trimmedQuery = query.trim();
  const archived = archivedModels(models);
  const ramos = searchMaterials(models.filter((model) => model.active).map((model) => ({ ...model, synonyms: [] })), query)
    .map((entry) => models.find((model) => model.id === entry.id))
    .filter((model): model is ModelRecord => model !== undefined);
  const liveIds = new Set(materials.map((material) => material.id));
  const newIds = (lastLoad?.created ?? []).map((entry) => entry.id).filter((id) => liveIds.has(id));
  const newSet = new Set(newIds);
  const insumos = newFirst(searchMaterials(materials.filter((material) => showHidden || material.active), query), newIds);
  const ramosEmpty = models.length === 0 && trimmedQuery === '';
  const insumosEmpty = materials.length === 0 && trimmedQuery === '';
  const activeMeta = TABS[activeIndex]!;
  const fabShown = tab === 'ramos' ? !ramosEmpty : !insumosEmpty;

  // The message an item screen leaves on return scrolls with the list, so it never shortens the pager with a fixed
  // box (D-07). Only the active side carries it, so the painted, inert side never repeats the message.
  const noticeFor = (side: CatalogTab) => (notice !== '' && side === tab ? (
    <View style={styles.headerNotice}><Notice text={notice} /></View>
  ) : null);

  // Over what entered: how many and from where, «Deshacer» beside it, and each row that stayed out with «Agregar».
  const loadFor = (side: CatalogTab) => {
    if (side !== 'insumos' || side !== tab || !lastLoad || (newIds.length === 0 && lastLoad.skipped.length === 0)) return noticeFor(side);
    return (
      <View style={styles.load}>
        {noticeFor(side)}
        {newIds.length > 0 && (
          <Notice text={loadHeadline(newIds.length, lastLoad.sourceLabel)}
            action={{ label: undoing ? 'Deshaciendo…' : 'Deshacer', disabled: undoing, accessibilityLabel: `Deshacer la carga de ${lastLoad.sourceLabel}`, onPress: () => void undoLoad() }} />
        )}
        {lastLoad.skipped.map((entry) => (
          <Notice key={entry.line} tone="ocre" text={skippedLine(entry)}
            action={{ label: 'Agregar', accessibilityLabel: entry.name ? `Agregar ${entry.name}` : `Agregar la fila ${entry.line}`, onPress: () => {
              addingSkipped.current = entry.line;
              openInsumo(null, entry.name ?? '');
            } }} />
        ))}
      </View>
    );
  };

  // Sin resultados: una sola forma, «+ Crear «…»» pegada al buscador (R3 4), la línea de por qué y «Limpiar búsqueda».
  const searchEmpty = (side: CatalogTab) => (
    <View style={styles.searchEmpty}>
      <SearchCreateRow query={trimmedQuery} onPress={() => (side === 'ramos' ? openSheet({ kind: 'ramo', model: null, name: trimmedQuery }) : openInsumo(null, trimmedQuery))} />
      <Text style={[t.meta, { color: c.meta }]}>{searchEmptyLine(side, trimmedQuery)}</Text>
      <SystemButton level="terciario" inline label="Limpiar búsqueda" onPress={() => handleQueryChange('')} />
    </View>
  );

  const ramosEmptyState = withoutAccount && onOpenAccount ? (
    <EmptyState kind="primer-uso" title={NO_ACCOUNT_TITLE} body="Entra con tu cuenta para ver los ramos del taller, o empieza uno en este teléfono."
      action={{ label: 'Entrar con mi cuenta', onPress: onOpenAccount }} secondary={{ label: 'Empezar uno aquí', onPress: () => openSheet({ kind: 'ramo', model: null }) }} />
  ) : (
    <EmptyState kind="primer-uso" title="Aún no tienes ramos" body="Guarda tus ramos con su receta para cotizar desde el mostrador."
      action={{ label: 'Agregar mi primer ramo', onPress: () => openSheet({ kind: 'ramo', model: null }) }} />
  );

  const ramosFooter = () => (
    <View style={styles.footer}>
      {ramos.length === 0 && trimmedQuery === '' && archived.length > 0 ? (
        <Text style={[t.meta, { color: c.meta }]}>Todos tus ramos están archivados.</Text>
      ) : null}
      {archived.length > 0 && trimmedQuery === '' ? (
        <ListRow title={archivedLabel(archived.length)} onPress={openArchived} accessibilityHint="Abre los ramos que ya no se ofrecen al cotizar" />
      ) : null}
    </View>
  );

  const renderTools = () => (insumosEmpty ? null : (
    <View style={styles.footer}>
      {insumos.length === 0 && trimmedQuery === '' ? <Text style={[t.meta, { color: c.meta }]}>Todo lo que tienes está como no disponible.</Text> : null}
      <View style={styles.tools}>
        <SystemSwitch label="Mostrar lo que no está disponible" value={showHidden} onChange={setShowHidden} divider />
        <ListRow title="Cargar desde Excel" accessibilityLabel="Cargar desde Excel" onPress={openImport} />
      </View>
    </View>
  ));

  const subScreen = open?.kind === 'ramo'
    ? <RamoScreen key={open.model?.id ?? 'nuevo'} api={api} model={open.model} initialName={open.name} onDone={finish} onQuote={onQuote} onGuardChange={onGuardChange} />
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
        {header}
        <Tabs items={TABS} value={tab} label="Vistas del catálogo" barTestID="catalog-tab-bar"
          onChange={(id) => selectTab(id)} onKeyDown={handleTabKeyDown} tabRef={(id, node) => { tabRefs.current[id] = node; }} />
        <View style={styles.search}>
          <SystemSearch value={query} onChangeText={handleQueryChange} placeholder="Ramo, flor o insumo" accessibilityLabel="Buscar ramo, flor o insumo" />
        </View>

        <View
          style={styles.pagerWrap}
          onLayout={(event) => {
            const width = Math.round(event.nativeEvent.layout.width);
            const height = Math.round(event.nativeEvent.layout.height);
            if (width > 0 && width !== pagerWidth) setPagerWidth(width);
            // Each side keeps the pager's height, so its list scrolls on its own instead of growing with its rows.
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
                    <CatalogRamoCard api={api} model={item} width={cardWidth} onPress={() => openSheet({ kind: 'ramo', model: item })} />
                  )}
                  ListEmptyComponent={trimmedQuery !== '' ? searchEmpty('ramos') : ramosEmpty ? ramosEmptyState : null}
                  ListHeaderComponent={noticeFor('ramos')}
                  ListFooterComponent={ramosFooter}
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
              {pagerWidth > 0 && (bothSides || tab === 'insumos') && (
                <FlatList
                  ref={insumosListRef}
                  data={insumos}
                  keyExtractor={(item) => item.id}
                  style={[styles.panelList, listWebStyle]}
                  contentContainerStyle={styles.insumosContent}
                  initialNumToRender={14}
                  maxToRenderPerBatch={10}
                  windowSize={7}
                  keyboardShouldPersistTaps="handled"
                  scrollEventThrottle={32}
                  onScroll={(event) => handleListScroll('insumos', event)}
                  onContentSizeChange={() => { if (restoring.current.insumos) restoreScroll('insumos'); }}
                  renderItem={({ item, index }) => {
                    const row = insumoRow(item, newSet.has(item.id));
                    return (
                      <ListRow title={row.title} status={row.status} meta={row.meta} value={row.value} valueMeta={row.valueMeta}
                          accessibilityLabel={row.spoken} onPress={() => openInsumo(item)} />
                    );
                  }}
                  ListEmptyComponent={trimmedQuery !== '' ? searchEmpty('insumos') : insumosEmpty ? (
                    <EmptyState kind="primer-uso" title="Aún no tienes insumos" body="Anota flores, follajes y envolturas por paquete; MACA calcula el precio por tallo o vara."
                      action={{ label: 'Agregar mi primer insumo', onPress: () => openInsumo(null) }} secondary={{ label: 'Cargar desde Excel', onPress: openImport }} />
                  ) : null}
                  ListHeaderComponent={loadFor('insumos')}
                  ListFooterComponent={renderTools}
                />
              )}
            </View>
          </ScrollView>
          {fabShown ? (
            <Fab icon={Plus} label={activeMeta.fab} accessibilityLabel={activeMeta.addLabel} style={styles.fab}
              onPress={() => (tab === 'ramos' ? openSheet({ kind: 'ramo', model: null }) : openInsumo(null))} />
          ) : null}
        </View>
      </View>

      {insumo ? (
        <InsumoScreen key={insumo.key} api={api} material={insumo.material} initialName={insumo.name} open={insumoShown}
          onDone={finish} onClosed={insumoGone} onGuardChange={onGuardChange} />
      ) : null}
      <SystemSheet open={archivedShown} title="Archivados" onClose={() => setArchivedShown(false)}
        onClosed={() => { opener.current?.focus?.(); opener.current = null; }}>
        {archived.map((model) => (
          <ArchivedRow key={model.id} api={api} model={model} onOpen={() => { setArchivedShown(false); openSheet({ kind: 'ramo', model }); }}
            onRestore={() => restore(model)} />
        ))}
      </SystemSheet>
    </View>
  );
}

function ArchivedRow({ api, model, onOpen, onRestore }: { api: SessionApi; model: ModelRecord; onOpen: () => void; onRestore: () => Promise<void> }) {
  const catalog = api.catalog;
  const line = catalog ? ramoPriceLine(ramoPrices(model, catalog.materials, catalog.factors)) : null;
  return (
    <ListRow title={model.name} meta={line ?? 'Revisa la receta'} onPress={onOpen} chevron={false}
      trailing={<SystemButton level="secundario" inline label="Restaurar" accessibilityLabel={`Restaurar ${model.name}`} busyLabel="Restaurando…" onPress={onRestore} />} />
  );
}

/** La tarjeta del ramo (P-54): la rejilla de Catálogo y «Desde un ramo» de Cotizar la comparten (#204). */
export function CatalogRamoCard({ api, model, onPress, width }: { api: SessionApi; model: ModelRecord; onPress: () => void; width?: number }) {
  const { uri, pending } = useImageSource(api, model.photoKey);
  const catalog = api.catalog;
  const line = catalog ? ramoPriceLine(ramoPrices(model, catalog.materials, catalog.factors)) : null;
  return (
    <View style={width ? { width } : styles.fill}>
      <PhotoCard title={model.name} figure={line} warning="Revisa la receta" uri={uri} pending={pending}
        accessibilityLabel={ramoSpoken(model.name, line)} onPress={() => { playSound('petalo'); onPress(); }} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  fill: { alignSelf: 'stretch' },
  hidden: { display: 'none' },
  header: { paddingHorizontal: spacing.page, paddingTop: spacing.s8 },
  // El título crece hasta 1.3× como todo título de pantalla, así al 200 % queda en un renglón (#190, #256).
  title: { minHeight: heights.touch, textAlignVertical: 'center' },
  search: { paddingHorizontal: spacing.page, paddingTop: spacing.s12, paddingBottom: spacing.s8 },
  loading: { paddingHorizontal: spacing.page, paddingTop: spacing.s16 },
  headerNotice: { marginBottom: spacing.s12 },
  pagerWrap: { flex: 1 },
  pager: { flex: 1 },
  pagerContent: { flexGrow: 1 },
  panel: { flexGrow: 0, flexShrink: 0 },
  panelFallback: { width: '100%' },
  panelList: { flex: 1 },
  // `heights.listBottom` libre al final: el botón flotante nunca tapa la última fila, tampoco al 200 %.
  panelContent: { paddingHorizontal: spacing.page, paddingTop: spacing.s8, paddingBottom: heights.listBottom + heights.fab, gap: spacing.s12 },
  // Fable (veredicto del #414): aire para que la última fila suba por encima del botón flotante.
  insumosContent: { paddingHorizontal: spacing.page, paddingTop: spacing.s8, paddingBottom: heights.listBottom + heights.fab },
  // Fable: el bloque final va en filas sueltas, separado de la lista por 24 de aire, sin tarjeta.
  tools: { marginTop: spacing.s24, alignSelf: 'stretch' },
  gridRow: { gap: spacing.s12, alignItems: 'flex-start' },
  load: { marginBottom: spacing.s12, gap: spacing.s8 },
  searchEmpty: { gap: spacing.s8 },
  footer: { marginTop: spacing.s16, gap: spacing.s12 },
  fab: { position: 'absolute', right: spacing.s16, bottom: spacing.s16 },
});
