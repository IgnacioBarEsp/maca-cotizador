import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
  ViewStyle,
} from 'react-native';
import { useFonts } from 'expo-font';
import { HomeGlyph117 } from './HomeGlyph117';
import { BIN_NOTICE555 } from './MoveToBin555.web';
import type { DraftRow117 } from '../quote/listDrafts117';
import {
  QUOTE_FILTERS_118,
  groupQuoteRows118,
  quoteFilterCounts118,
  quoteStatusText118,
  selectQuoteRows118,
  type QuoteFilter118,
  type QuoteRow118,
} from '../quote/marks118';
import { registrarFilaGestos118, type AccionGestos118, type FilaGestos118 } from './gestosWeb118';
import {
  activarControlHermano118,
  controlHermano118,
  estaDeshabilitado118,
  hayDomGestos118,
} from './gestosAdaptadores118';
import type { QuoteGestureIntentKind118 } from './quoteIntent118';

type LegacyFilter117 = 'Borradores' | 'Por responder' | 'Aceptadas' | 'Sin interés' | 'Falta apartar';
export type DraftFilter117 = QuoteFilter118 | LegacyFilter117;

type DraftList117Props = {
  rows: readonly DraftRow117[];
  lastId: string | null;
  night: boolean;
  textScale: number;
  back: boolean;
  waiting: boolean;
  filter?: DraftFilter117;
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  onFilter: (filter?: DraftFilter117) => void;
  onHome: () => void;
  onPick: (id: string) => void;
  /** #647: optional sidecar actions; QuoteDesk wires them to the shared writer. */
  onArchive?: (id: string, archived: boolean) => Promise<boolean | void> | boolean | void;
  onMoveToBin?: (id: string) => Promise<string | null | void> | string | null | void;
  onUndoMoveToBin?: (id: string, opId: string) => Promise<boolean | void> | boolean | void;
  canSaveModel117?: boolean;
  onOpenOrder118?: (orderId: string, receipt?: boolean) => void;
  /** #657 Major 2: intención declarativa ligada a la cotización exacta y a la sesión. */
  onGestureIntent118?: (id: string, kind: QuoteGestureIntentKind118) => void;
};

function initialFilter(filter: DraftFilter117 | undefined, waiting: boolean): QuoteFilter118 {
  if (filter === 'Por responder' || waiting) return 'Esperan respuesta';
  if (filter === 'Falta apartar') return 'Apartadas';
  if (filter === 'Borradores') return 'Sin compartir';
  if (filter === 'Archivar' as unknown as DraftFilter117) return 'Archivadas';
  if (filter !== undefined && (QUOTE_FILTERS_118 as readonly string[]).includes(filter)) return filter as QuoteFilter118;
  return 'Todas';
}

function localTodayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function DraftList117({
  rows,
  night,
  textScale,
  back,
  waiting,
  filter,
  loading,
  failed,
  onRetry,
  onFilter,
  onHome,
  onPick,
  onArchive,
  onMoveToBin,
  onUndoMoveToBin,
  canSaveModel117,
  onOpenOrder118,
  onGestureIntent118,
}: DraftList117Props) {
  const [fontsLoaded] = useFonts({
    Jakarta400: require('../../assets/fonts/Jakarta400.ttf'),
    Jakarta600: require('../../assets/fonts/Jakarta600.ttf'),
    Caslon400: require('../../assets/fonts/Caslon400.ttf'),
  });
  const { width, fontScale: nativeFontScale } = useWindowDimensions();
  const isWeb = Platform.OS === 'web';
  const effectiveTextScale = isWeb && Number.isFinite(textScale) && textScale > 0 ? textScale : 1;
  const fontScale = isWeb ? effectiveTextScale : (Number.isFinite(nativeFontScale) && nativeFontScale > 0 ? nativeFontScale : 1);
  const px = (value: number): number => (isWeb ? value * effectiveTextScale : value);
  const contentWidth = Math.max(0, Math.min(width - 40, 980));
  const compact = width < 480;

  const [query, setQuery] = useState('');
  const [current, setCurrent] = useState<QuoteFilter118>(() => initialFilter(filter, waiting));
  useEffect(() => {
    setCurrent(initialFilter(filter, waiting));
  }, [filter, waiting]);
  const [searchFocused, setSearchFocused] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmBin, setConfirmBin] = useState<QuoteRow118 | null>(null);
  const [moved, setMoved] = useState<{ id: string; title: string; opId: string | null; busy: boolean } | null>(null);
  const [actionError, setActionError] = useState<{ id: string; action: 'archive' | 'move' | 'undo'; message: string } | null>(null);
  const rowsRef = useRef(rows);
  rowsRef.current = rows;
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;
  const onArchiveRef = useRef(onArchive);
  onArchiveRef.current = onArchive;
  const onMoveToBinRef = useRef(onMoveToBin);
  onMoveToBinRef.current = onMoveToBin;
  const canSaveModelRef = useRef(canSaveModel117);
  canSaveModelRef.current = canSaveModel117;
  const onOpenOrderRef = useRef(onOpenOrder118);
  onOpenOrderRef.current = onOpenOrder118;
  const onGestureIntentRef = useRef(onGestureIntent118);
  onGestureIntentRef.current = onGestureIntent118;

  useEffect(() => {
    if (!hayDomGestos118()) return;
    const idDeFila = (el: HTMLElement): string => {
      const raw = el.getAttribute('data-testid') ?? '';
      return raw.startsWith('draft-row-') ? raw.slice('draft-row-'.length) : '';
    };
    const filaDe = (el: HTMLElement): (DraftRow117 & { orderId?: string; hasPayments?: boolean }) | null => {
      const id = idDeFila(el);
      if (!id) return null;
      return rowsRef.current.find((row) => row.id === id) as (DraftRow117 & { orderId?: string; hasPayments?: boolean }) | undefined ?? null;
    };
    const botonDe = (el: HTMLElement, tipo: 'archive' | 'bin'): HTMLButtonElement | null => {
      const control = controlHermano118(el, `[data-testid^="draft-${tipo}-"]`);
      return control && !estaDeshabilitado118(control) ? control : null;
    };
    const pedirGesto = (id: string, kind: QuoteGestureIntentKind118): void => {
      const intent = onGestureIntentRef.current;
      if (intent) intent(id, kind);
      else onPickRef.current(id);
    };
    const spec: FilaGestos118 = {
      id: 'cotizaciones-taller-118',
      sel: '[data-testid^="draft-row-"]',
      puede: (el) => !!filaDe(el),
      izq: (el) => {
        const row = filaDe(el);
        if (!row) return [];
        const acts: AccionGestos118[] = [];
        if (!row.booked) {
          acts.push({
            t: 'Compartir', ico: 'compartir', tono: 'verde',
            puede: () => {
              const current = filaDe(el);
              return !!current && !current.booked;
            },
            run: () => pedirGesto(row.id, 'share'),
          });
        }
        if (onArchiveRef.current && botonDe(el, 'archive')) {
          acts.push({
            t: row.archived === true ? 'Sacar del archivo' : 'Archivar',
            ico: row.archived === true ? 'sacar' : 'archivar',
            tono: 'tinta',
            puede: () => !!onArchiveRef.current && !!botonDe(el, 'archive'),
            run: (target) => { activarControlHermano118(target, '[data-testid^="draft-archive-"]'); },
          });
        }
        return acts;
      },
      menu: (el) => {
        const row = filaDe(el);
        if (!row) return null;
        const items: AccionGestos118[] = [
          {
            t: 'Abrir la cotización', ico: 'abrir',
            run: () => onPickRef.current(row.id),
          },
        ];
        if (!row.booked) {
          items.push({
            t: 'Compartir por WhatsApp', ico: 'compartir', tono: 'verde',
            run: () => pedirGesto(row.id, 'share'),
          });
          items.push({
            t: 'Copiar el mensaje', ico: 'copiar',
            run: () => pedirGesto(row.id, 'copyMessage'),
          });
          if (canSaveModelRef.current === true && row.status === 'borrador') {
            items.push({
              t: 'Guardar como ramo nuevo', ico: 'receta',
              run: () => pedirGesto(row.id, 'saveModel'),
            });
          }
        } else {
          const orderId = row.orderId;
          if (orderId !== undefined && onOpenOrderRef.current) {
            items.push({
              t: 'Ver el pedido', ico: 'abrir',
              run: () => onOpenOrderRef.current?.(orderId),
            });
            if (row.hasPayments === true) {
              items.push({
                t: 'Ver el comprobante', ico: 'comprobante',
                run: () => onOpenOrderRef.current?.(orderId, true),
              });
            }
          }
        }
        if (onArchiveRef.current && botonDe(el, 'archive')) {
          items.push({
            t: row.archived === true ? 'Sacar del archivo' : 'Archivar',
            ico: row.archived === true ? 'sacar' : 'archivar',
            tono: 'tinta',
            run: (target) => { activarControlHermano118(target, '[data-testid^="draft-archive-"]'); },
          });
        }
        if (onMoveToBinRef.current && row.archived !== true && botonDe(el, 'bin')) {
          items.push({
            t: 'Eliminar', ico: 'cancelar', tono: 'rojo',
            run: (target) => { activarControlHermano118(target, '[data-testid^="draft-bin-"]'); },
          });
        }
        return {
          t: row.title,
          s: row.detail || 'Mis cotizaciones',
          items,
        };
      },
    };
    const desregistrar = registrarFilaGestos118(spec);
    return () => { desregistrar(); };
  }, []);

  const palette = {
    ink: night ? '#f2e6d2' : '#183551',
    muted: night ? '#c1cfce' : '#516173',
    gold: night ? '#efc17b' : '#895d22',
    hairline: night ? '#556976' : '#dcd6c9',
    paper: night ? '#26313b' : '#fffdf7',
    line: night ? 'rgba(160,190,230,.12)' : 'rgba(70,110,160,.12)',
    primaryBg: night ? '#eedec0' : '#183551',
    primaryInk: night ? '#16232d' : '#fffef9',
  };
  const h1Font = fontsLoaded ? styles.fontCaslon400 : null;
  const bodyFont = fontsLoaded ? styles.fontJakarta400 : null;
  const strongFont = fontsLoaded ? styles.fontJakarta600 : null;

  const projected = rows as readonly QuoteRow118[];
  const counts = useMemo(() => quoteFilterCounts118(projected, query), [projected, query]);
  const selection = useMemo(() => selectQuoteRows118(projected, query, current), [projected, query, current]);
  const groups = useMemo(() => groupQuoteRows118(selection, localTodayIso()), [selection]);
  const trimmedQuery = query.trim();
  const isEmpty = selection.length === 0;

  const applyFilter = (next: QuoteFilter118): void => {
    setCurrent(next);
    onFilter(next);
  };

  const doArchive = async (row: QuoteRow118): Promise<void> => {
    if (busyId !== null) return;
    if (!onArchive) {
      setActionError({ id: row.id, action: 'archive', message: 'No se pudo guardar el cambio. Reintentar.' });
      return;
    }
    setBusyId(row.id);
    setActionError(null);
    try {
      const result = await onArchive(row.id, row.archived !== true);
      if (result === false) throw new Error('failed');
    } catch {
      setActionError({ id: row.id, action: 'archive', message: 'No se pudo guardar el cambio. Reintentar.' });
    } finally {
      setBusyId(null);
    }
  };

  const confirmMove = async (): Promise<void> => {
    const row = confirmBin;
    if (!row || busyId !== null) return;
    setBusyId(row.id);
    setActionError(null);
    try {
      if (!onMoveToBin) throw new Error('missing');
      const result = await onMoveToBin(row.id);
      if (result === null) throw new Error('failed');
      setConfirmBin(null);
      setMoved({
        id: row.id,
        title: row.title,
        opId: typeof result === 'string' ? result : null,
        busy: false,
      });
    } catch {
      setActionError({ id: row.id, action: 'move', message: 'No se pudo mover a la papelera. Reintentar.' });
    } finally {
      setBusyId(null);
    }
  };

  const undoMove = async (): Promise<void> => {
    if (!moved || moved.busy) return;
    if (!moved.opId || !onUndoMoveToBin) {
      setActionError({ id: moved.id, action: 'undo', message: 'No se pudo deshacer. Reintentar.' });
      return;
    }
    setMoved({ ...moved, busy: true });
    setActionError(null);
    try {
      const result = await onUndoMoveToBin(moved.id, moved.opId);
      if (result === false) throw new Error('failed');
      setMoved(null);
    } catch {
      setMoved({ ...moved, busy: false });
      setActionError({ id: moved.id, action: 'undo', message: 'No se pudo deshacer. Reintentar.' });
    }
  };

  let emptyMessage = 'No hay cotizaciones aquí.';
  if (trimmedQuery.length > 0) emptyMessage = `Ninguna cotización con «${trimmedQuery}».`;
  else if (current === 'Archivadas') emptyMessage = 'No hay cotizaciones archivadas.';

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
      <View style={[styles.content, { width: contentWidth, paddingTop: width > 850 ? 38 : 20 }]}>
        {back ? (
          <Pressable
            testID="draft-back"
            accessibilityRole="button"
            accessibilityLabel="Volver"
            onPress={onHome}
            style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
          >
            <View style={styles.backIconFlip}>
              <HomeGlyph117 icon="arrow" color={palette.ink} size={20} />
            </View>
            <Text allowFontScaling={!isWeb} style={[styles.backText, strongFont, { color: palette.ink, fontSize: px(14.4), lineHeight: px(20) }]}>
              Volver
            </Text>
          </Pressable>
        ) : null}

        <View style={[styles.headerRow, { marginBottom: compact ? 16 : 20 }]}>
          <Text
            accessibilityRole="header"
            accessibilityLabel="Mis cotizaciones"
            allowFontScaling={!isWeb}
            style={[styles.h1, h1Font, { color: palette.ink, fontSize: px(compact ? 30.56 : 43.52), lineHeight: px(compact ? 37.28 : 53.08) }]}
          >
            Mis cotizaciones
          </Text>
          <Pressable
            testID="draft-start"
            accessibilityRole="button"
            accessibilityLabel="Cotizar"
            onPress={onHome}
            style={({ pressed }) => [styles.primaryButton, { backgroundColor: palette.primaryBg }, pressed && styles.pressed]}
          >
            <HomeGlyph117 icon="plus" color={palette.primaryInk} size={20} />
            <Text allowFontScaling={!isWeb} style={[styles.primaryText, h1Font, { color: palette.primaryInk, fontSize: px(16), lineHeight: px(21.6) }]}>
              Cotizar
            </Text>
          </Pressable>
        </View>

        <View style={[styles.searchRow, { borderBottomColor: searchFocused ? palette.gold : palette.muted }]}>
          <HomeGlyph117 icon="search" color={palette.muted} size={20} />
          <TextInput
            testID="draft-search"
            accessible
            accessibilityLabel="Buscar cotizaciones"
            value={query}
            onChangeText={(value) => { onFilter(); setQuery(value); }}
            placeholder="Busca un ramo, clienta o folio"
            placeholderTextColor={palette.muted}
            selectionColor={palette.gold}
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="search"
            underlineColorAndroid="transparent"
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            allowFontScaling={!isWeb}
            style={[styles.searchInput, bodyFont, { color: palette.ink, fontSize: px(15.04), lineHeight: px(21) }]}
          />
        </View>

        <View style={[styles.filterRow, { borderBottomColor: palette.hairline }]} accessibilityRole="radiogroup" accessibilityLabel="Qué cotizaciones ver">
          {QUOTE_FILTERS_118.map((label, index) => {
            const active = current === label;
            return (
              <Pressable
                key={label}
                testID={`draft-filter-${index}`}
                accessibilityRole="button"
                accessibilityLabel={label}
                accessibilityState={{ selected: active }}
                onPress={() => applyFilter(label)}
                style={({ pressed }) => [styles.filterButton, { borderBottomColor: active ? palette.gold : 'transparent' }, pressed && styles.pressed]}
              >
                <Text allowFontScaling={!isWeb} style={[styles.filterText, active ? strongFont : bodyFont, { color: night ? (active ? palette.gold : palette.muted) : (active ? palette.ink : '#324f67'), fontSize: px(14.56), lineHeight: px(20) }]}>
                  {label} <Text style={[styles.countText, { color: palette.muted }]}>{counts[label]}</Text>
                </Text>
              </Pressable>
            );
          })}
        </View>
        {current === 'Archivadas' ? (
          <Text allowFontScaling={!isWeb} style={[bodyFont, styles.caption, { color: palette.muted, fontSize: px(13.6), lineHeight: px(20) }]}>
            Las que guardaste aparte.
          </Text>
        ) : null}

        {actionError !== null ? (
          <View style={styles.actionError} accessibilityRole="alert" accessibilityLiveRegion="assertive">
            <Text style={[bodyFont, { color: palette.ink, fontSize: px(14.4), lineHeight: px(20) }]}>{actionError.message}</Text>
            <Pressable
              testID="draft-action-retry"
              accessibilityRole="button"
              accessibilityLabel="Reintentar"
              onPress={() => {
                const row = projected.find((item) => item.id === actionError.id);
                setActionError(null);
                if (actionError.action === 'archive' && row) void doArchive(row);
                else if (actionError.action === 'move' && row) setConfirmBin(row);
                else if (actionError.action === 'undo') void undoMove();
              }}
              style={styles.actionButton}
            >
              <Text style={[strongFont, { color: palette.gold, fontSize: px(14.4), lineHeight: px(20) }]}>Reintentar</Text>
            </Pressable>
          </View>
        ) : null}

        {moved !== null ? (
          <View style={styles.binNotice} accessibilityLiveRegion="polite" testID="draft-bin-notice">
            <Text style={[bodyFont, { color: '#ffffff', fontSize: px(14.4), lineHeight: px(20) }]}>
              {`${moved.title}. ${BIN_NOTICE555}`}
            </Text>
            <Pressable
              testID="draft-bin-undo"
              accessibilityRole="button"
              accessibilityLabel="Deshacer"
              disabled={moved.busy}
              onPress={() => { void undoMove(); }}
              style={styles.actionButton}
            >
              <Text style={[strongFont, { color: '#ffdf9e', fontSize: px(14.4), lineHeight: px(20) }]}>
                {moved.busy ? 'Restaurando…' : 'Deshacer'}
              </Text>
            </Pressable>
          </View>
        ) : null}

        {failed ? (
          <View style={styles.stateBox}>
            <Text accessibilityLiveRegion="polite" style={[bodyFont, styles.stateText, { color: palette.ink, fontSize: px(15.04), lineHeight: px(22) }]}>
              No se pudieron leer las cotizaciones
            </Text>
            <Pressable testID="draft-retry" accessibilityRole="button" accessibilityLabel="Reintentar" onPress={onRetry} style={[styles.actionButton, { borderColor: palette.gold }]}>
              <Text style={[strongFont, { color: palette.gold, fontSize: px(14.4), lineHeight: px(20) }]}>Reintentar</Text>
            </Pressable>
          </View>
        ) : loading ? (
          <View style={styles.stateBox}>
            <Text accessibilityLiveRegion="polite" style={[bodyFont, { color: palette.muted, fontSize: px(15.04), lineHeight: px(22) }]}>Cargando.</Text>
          </View>
        ) : isEmpty ? (
          <View style={styles.stateBox}>
            <HomeGlyph117 icon="flower" color={night ? palette.ink : '#926627'} size={32} />
            <Text accessibilityLiveRegion="polite" style={[bodyFont, styles.emptyText, { color: palette.ink, fontSize: px(15.04), lineHeight: px(22) }]}>
              {emptyMessage}
            </Text>
            <Pressable testID="draft-empty-action" accessibilityRole="button" accessibilityLabel="Cotizar un ramo" onPress={onHome} style={[styles.actionButton, { borderColor: palette.gold }]}>
              <Text style={[bodyFont, { color: night ? '#c9dfec' : '#204766', fontSize: px(14.72), lineHeight: px(20) }]}>Cotizar un ramo</Text>
            </Pressable>
          </View>
        ) : (
          <View>
            {groups.map((group) => (
              <View key={group.title} style={styles.group}>
                <Text style={[strongFont, { color: palette.muted, fontSize: px(13.28), lineHeight: px(19) }]}>{group.title}</Text>
                {group.rows.map((row) => {
                  const statusText = quoteStatusText118(row);
                  const busy = busyId === row.id;
                  return (
                    <View
                      key={row.id}
                      style={[styles.hoja, { backgroundColor: palette.paper, borderColor: palette.hairline, boxShadow: 'none' }, row.archived === true ? { opacity: 0.86 } : null]}
                    >
                      <Pressable
                        testID={`draft-row-${row.id}`}
                        accessibilityRole="button"
                        accessibilityLabel={`${statusText}. ${row.title}. ${row.detail} · ${row.when}`}
                        focusable
                        onPress={() => onPick(row.id)}
                        style={({ pressed }) => [styles.rowMain, pressed && styles.pressed]}
                      >
                        <View style={styles.rowCopy}>
                          <Text style={[styles.title, h1Font, { color: palette.ink, fontSize: px(compact ? 17.6 : 19.2), lineHeight: px(26) }]}>{row.title}</Text>
                          <Text style={[bodyFont, { color: palette.muted, fontSize: px(13.68), lineHeight: px(20) }]}>{`${row.detail} · ${row.when}`}</Text>
                        </View>
                        <Text testID={`draft-status-${row.id}`} style={[strongFont, styles.sello, { color: palette.gold }]}>{statusText}</Text>
                      </Pressable>
                      <View style={styles.rowActions}>
                        <Pressable
                          testID={`draft-archive-${row.id}`}
                          accessibilityRole="button"
                          accessibilityLabel={row.archived === true ? 'Sacar del archivo' : 'Archivar'}
                          disabled={busyId !== null}
                          onPress={() => { void doArchive(row); }}
                          style={({ pressed }) => [styles.rowAction, pressed && styles.pressed]}
                        >
                          <Text style={[strongFont, { color: palette.gold, fontSize: px(13.76), lineHeight: px(19) }]}>
                            {busy ? 'Guardando…' : row.archived === true ? 'Sacar del archivo' : 'Archivar'}
                          </Text>
                        </Pressable>
                        <Pressable
                          testID={`draft-bin-${row.id}`}
                          accessibilityRole="button"
                          accessibilityLabel="Mover a la papelera"
                          disabled={busyId !== null || row.archived === true}
                          onPress={() => { setActionError(null); setConfirmBin(row); }}
                          style={({ pressed }) => [styles.rowAction, pressed && styles.pressed, row.archived === true && { opacity: 0.5 }]}
                        >
                          <Text style={[strongFont, { color: night ? '#ffb5a8' : '#9b2c2c', fontSize: px(13.76), lineHeight: px(19) }]}>
                            Mover a la papelera
                          </Text>
                        </Pressable>
                      </View>
                    </View>
                  );
                })}
              </View>
            ))}
          </View>
        )}

        {confirmBin !== null ? (
          <View style={styles.confirmOverlay} accessibilityViewIsModal accessibilityRole="alert">
            <View testID="draft-bin-sheet" style={[styles.confirmSheet, { backgroundColor: night ? '#101c2c' : '#fff9ef', borderColor: palette.hairline }]}>
              <Text accessibilityRole="header" style={[h1Font, { color: palette.ink, fontSize: px(24), lineHeight: px(30) }]}>Mover a la papelera</Text>
              <Text style={[strongFont, { color: palette.ink, fontSize: px(15.36), lineHeight: px(22) }]}>{confirmBin.title}</Text>
              <Text style={[bodyFont, { color: palette.muted, fontSize: px(14.4), lineHeight: px(21) }]}>
                Se conserva completa. Puedes recuperarla después en Papelera.
              </Text>
              <Pressable
                testID="draft-bin-keep"
                accessibilityRole="button"
                accessibilityLabel="Conservar"
                disabled={busyId !== null}
                onPress={() => setConfirmBin(null)}
                style={[styles.sheetButton, { borderColor: palette.ink }]}
              >
                <Text style={[strongFont, { color: palette.ink, fontSize: px(14.72), lineHeight: px(20) }]}>Conservar</Text>
              </Pressable>
              <Pressable
                testID="draft-bin-confirm"
                accessibilityRole="button"
                accessibilityLabel="Mover a la papelera"
                disabled={busyId !== null}
                onPress={() => { void confirmMove(); }}
                style={[styles.sheetButton, { backgroundColor: night ? '#f3e6d2' : '#183551' }]}
              >
                <Text style={[strongFont, { color: night ? '#16232d' : '#fffef9', fontSize: px(14.72), lineHeight: px(20) }]}>
                  {busyId !== null ? 'Moviendo…' : 'Mover a la papelera'}
                </Text>
              </Pressable>
            </View>
          </View>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  scrollContent: { alignItems: 'center' },
  content: { paddingBottom: 142 },
  backButton: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', minHeight: 48, marginBottom: 4, minWidth: 48, gap: 6, paddingRight: 8 },
  backIconFlip: { width: 20, height: 20, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '180deg' }] },
  backText: { includeFontPadding: false },
  headerRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 6 },
  h1: { flexShrink: 1, maxWidth: '100%', includeFontPadding: false },
  primaryButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', minWidth: 100, minHeight: 48, gap: 8, paddingHorizontal: 14, paddingVertical: 4, borderRadius: 14 },
  primaryText: { includeFontPadding: false },
  searchRow: { flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingHorizontal: 3, gap: 10, borderBottomWidth: 1 },
  searchInput: { flex: 1, ...(Platform.OS === 'web' ? { minWidth: 0, width: 0 } : {}), minHeight: 48, paddingHorizontal: 0, paddingVertical: 0 },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 0, marginTop: 6, marginBottom: 12, borderBottomWidth: 1 },
  filterButton: { minWidth: 48, minHeight: 48, maxWidth: '100%', paddingHorizontal: 2, justifyContent: 'center', borderBottomWidth: 3, borderBottomColor: 'transparent' },
  filterText: { textAlign: 'center', includeFontPadding: false },
  countText: { fontSize: 12 },
  caption: { marginBottom: 12 },
  group: { marginTop: 12, gap: 12 },
  hoja: {
    borderRadius: 3,
    borderWidth: 1,
    padding: 16,
    gap: 10,
    ...(Platform.OS === 'web'
      ? ({
          backgroundImage:
            'linear-gradient(90deg, transparent 0 14px, rgba(196,92,92,.35) 14px 15.5px, transparent 15.5px), linear-gradient(90deg, rgba(70,110,160,.12) 1px, transparent 1px) 0 8px / 14px 14px, linear-gradient(180deg, rgba(70,110,160,.12) 1px, transparent 1px) 0 8px / 14px 14px',
        } as unknown as ViewStyle)
      : null),
  },
  rowMain: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, minHeight: 48 },
  rowCopy: { flexGrow: 1, flexShrink: 1, minWidth: 180, gap: 2 },
  title: { includeFontPadding: false },
  sello: { borderWidth: 2, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2, transform: [{ rotate: '-4deg' }] },
  rowActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  rowAction: { minHeight: 48, minWidth: 48, justifyContent: 'center', paddingHorizontal: 4 },
  actionButton: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 8 },
  actionError: { marginTop: 12, gap: 6, alignItems: 'flex-start' },
  binNotice: { marginTop: 12, marginBottom: 4, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: '#173653', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
  stateBox: { alignItems: 'center', marginTop: 32, paddingHorizontal: 12 },
  stateText: { textAlign: 'center' },
  emptyText: { textAlign: 'center', marginTop: 10 },
  pressed: { opacity: 0.72 },
  confirmOverlay: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 40, backgroundColor: 'rgba(19,46,82,.5)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  confirmSheet: { width: '100%', maxWidth: 440, borderRadius: 24, borderWidth: 1, padding: 20, gap: 14 },
  sheetButton: { minHeight: 48, borderWidth: 1, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  fontJakarta400: { fontFamily: 'Jakarta400' },
  fontJakarta600: { fontFamily: 'Jakarta600' },
  fontCaslon400: { fontFamily: 'Caslon400' },
});
