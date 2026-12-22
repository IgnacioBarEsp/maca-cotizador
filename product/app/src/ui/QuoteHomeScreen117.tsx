import * as React from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import type { ImageSourcePropType } from 'react-native';
import { useFonts } from 'expo-font';
import { HomeIntro117 } from './HomeIntro117';
import { HomeShortcuts117 } from './HomeShortcuts117';
import { HomeFollow117 } from './HomeFollow117';
import { HomeQuotes117 } from './HomeQuotes117';
import { BIN_NOTICE555 } from './MoveToBin555.web';
import { useGestosInicio118, type GestosInicioPort118 } from './gestosInicio118';
import { homeLayout117 } from './quoteHome117';
import { visibleSizes118 } from '../../../shared/src/domain/bouquet-size117';
import { anunciarGestos118 } from './gestosWeb118';
import type { HomeData117, HomeLook117, HomeOpen117, HomeRow117 } from './quoteHome117';

type QuoteHome117Props = {
  night: boolean;
  textScale?: number;
  data: HomeData117;
  flower?: ImageSourcePropType;
  onOpen: HomeOpen117;
  /** #657 · mismas acciones autorizadas de QuoteDesk para las filas de Inicio. */
  gestos?: GestosInicioPort118;
};

export function QuoteHome117(props: QuoteHome117Props) {
  return <QuoteHomeBody117 key={props.data.sessionKey} {...props} />;
}

function QuoteHomeBody117({ night, textScale, data, flower, onOpen, gestos }: QuoteHome117Props) {
  const [fontsLoaded, fontError] = useFonts({
    Jakarta400: require('../../assets/fonts/Jakarta400.ttf'),
    Jakarta600: require('../../assets/fonts/Jakarta600.ttf'),
    Caslon400: require('../../assets/fonts/Caslon400.ttf'),
  });
  const win = useWindowDimensions();
  const [measured, setMeasured] = React.useState<number | null>(null);
  const [confirmBin, setConfirmBin] = React.useState<HomeRow117 | null>(null);
  const [moved, setMoved] = React.useState<{ id: string; title: string; opId: string; busy: boolean } | null>(null);
  const [binBusy, setBinBusy] = React.useState(false);
  const [binError, setBinError] = React.useState<string | null>(null);
  const keepRef = React.useRef<View>(null);
  const undoRef = React.useRef<View>(null);
  const orderUndoRef = React.useRef<View>(null);
  const avisoPedido = gestos?.avisoPedido ?? null;
  const orderNoticeToken = avisoPedido?.deshacer ? avisoPedido.token : null;
  useGestosInicio118({
    data,
    onOpen,
    port: gestos,
    eliminarCotizacion: (row) => { setBinError(null); setConfirmBin(row); },
  });
  React.useEffect(() => {
    if (!confirmBin) return undefined;
    if (Platform.OS === 'web') {
      const onKeyDown = (event: KeyboardEvent): void => {
        if (event.key !== 'Escape' || binBusy) return;
        event.preventDefault();
        event.stopPropagation();
        setConfirmBin(null);
      };
      document.addEventListener('keydown', onKeyDown, true);
      return () => document.removeEventListener('keydown', onKeyDown, true);
    }
    return undefined;
  }, [confirmBin, binBusy]);
  React.useEffect(() => {
    if (!confirmBin) return;
    const timer = setTimeout(() => {
      try { (keepRef.current as unknown as HTMLElement | null)?.focus?.({ preventScroll: true }); } catch { /* sin foco */ }
    }, 0);
    return () => clearTimeout(timer);
  }, [confirmBin]);
  React.useEffect(() => {
    if (!moved) return;
    const timer = setTimeout(() => {
      try { (undoRef.current as unknown as HTMLElement | null)?.focus?.({ preventScroll: true }); } catch { /* sin foco */ }
    }, 0);
    return () => clearTimeout(timer);
  }, [moved]);
  React.useEffect(() => {
    if (orderNoticeToken === null) return;
    const timer = setTimeout(() => {
      try { (orderUndoRef.current as unknown as HTMLElement | null)?.focus?.({ preventScroll: true }); } catch { /* sin foco */ }
    }, 0);
    return () => clearTimeout(timer);
  }, [orderNoticeToken]);
  if (!fontsLoaded && !fontError) return null;
  const width = measured ?? win.width;
  const rawScale = Platform.OS === 'web' ? (textScale ?? 1) : win.fontScale;
  const scale = Math.min(2, Math.max(1, Number.isFinite(rawScale) ? rawScale : 1));
  const layout = homeLayout117(width, scale);
  const look: HomeLook117 = { night, width, scale, fonts: fontsLoaded && !fontError };
  const active = data.bouquets.filter((bouquet) => bouquet.active && visibleSizes118(bouquet).length > 0);
  const quick = [...active.filter((bouquet) => bouquet.favorite === true), ...active.filter((bouquet) => bouquet.favorite !== true)]
    .slice(0, 4)
    .map((bouquet) => ({
      id: bouquet.id,
      name: bouquet.name,
      sizeId: visibleSizes118(bouquet)[0]?.id ?? null,
      favorite: bouquet.favorite === true,
    }));
  const confirmMove = async (): Promise<void> => {
    const row = confirmBin;
    const mover = gestos?.moverCotizacionAPapelera;
    if (!row || binBusy) return;
    if (!mover) {
      setBinError('No se pudo mover a la papelera. Reintentar.');
      return;
    }
    setBinBusy(true);
    setBinError(null);
    try {
      const result = await mover(row.id);
      if (typeof result !== 'string' || result.length === 0) {
        setBinError('No se pudo mover a la papelera. Reintentar.');
        return;
      }
      setMoved({ id: row.id, title: row.title, opId: result, busy: false });
      setConfirmBin(null);
      if (typeof document !== 'undefined') anunciarGestos118(document, `${row.title}: a la Papelera. Ofrece Deshacer.`);
    } catch {
      setBinError('No se pudo mover a la papelera. Reintentar.');
    } finally {
      setBinBusy(false);
    }
  };
  const undoMove = async (): Promise<void> => {
    const current = moved;
    const undo = gestos?.deshacerMoverCotizacion;
    if (!current || current.busy) return;
    if (!undo) {
      setBinError('No se pudo deshacer. Reintentar.');
      return;
    }
    setMoved({ ...current, busy: true });
    setBinError(null);
    try {
      const result = await undo(current.id, current.opId);
      if (result === false) throw new Error('undo');
      setMoved(null);
      if (typeof document !== 'undefined') anunciarGestos118(document, 'Cotización devuelta a la lista.');
    } catch {
      setMoved((previous) => previous && previous.id === current.id ? { ...previous, busy: false } : previous);
      setBinError('No se pudo deshacer. Reintentar.');
    }
  };
  const palette = {
    ink: night ? '#f2e6d2' : '#183551',
    muted: night ? '#c1cfce' : '#516173',
    paper: night ? '#101c2c' : '#fff9ef',
    border: night ? '#556976' : '#dcd6c9',
    primaryBg: night ? '#f3e6d2' : '#183551',
    primaryInk: night ? '#16232d' : '#fffef9',
    danger: night ? '#ffb5a8' : '#9b2c2c',
  };
  const modalWeb = Platform.OS === 'web'
    ? ({ role: 'dialog', 'aria-modal': true } as unknown as Record<string, unknown>)
    : {};
  return (
    <View style={styles.root}>
      <ScrollView style={styles.scroll} testID="home-scroll" keyboardShouldPersistTaps="handled">
        <View style={styles.measure} onLayout={({ nativeEvent }) => setMeasured(nativeEvent.layout.width)}>
          <View
            testID="home-body"
            style={[styles.body, { width: layout.content, paddingTop: width <= 850 ? 6 : 38, paddingBottom: 70 }]}
          >
            <HomeIntro117 look={look} dateLabel={data.dateLabel} save={data.save} flower={flower} onOpen={onOpen} />
            <View testID="home-layout" style={[styles.layout, { gap: layout.gap }]}>
              <View style={[styles.primary, { width: layout.column }]}>
                <HomeShortcuts117 look={look} onOpen={onOpen} />
                <HomeQuotes117 look={look} feed={data.feed} onOpen={onOpen} />
                {!layout.desktop ? <HomeFollow117 look={look} feed={data.feed} onOpen={onOpen} /> : null}
              </View>
              {layout.desktop ? (
                <View style={{ width: layout.aside }}>
                  <HomeFollow117 look={look} feed={data.feed} onOpen={onOpen} quick={quick} />
                </View>
              ) : null}
            </View>
          </View>
        </View>
      </ScrollView>
      {confirmBin !== null ? (
        <View style={styles.confirmOverlay} accessibilityViewIsModal accessibilityRole="alert" {...modalWeb}>
          <View testID="home-bin-sheet" style={[styles.confirmSheet, { backgroundColor: palette.paper, borderColor: palette.border }]}>
            <Text accessibilityRole="header" style={[styles.sheetTitle, { color: palette.ink }]}>Mover a la papelera</Text>
            <Text style={[styles.sheetStrong, { color: palette.ink }]}>{confirmBin.title}</Text>
            <Text style={[styles.sheetBody, { color: palette.muted }]}>Se conserva completa. Puedes recuperarla después en Papelera.</Text>
            {binError ? <Text accessibilityLiveRegion="polite" role="alert" style={{ color: palette.danger }}>{binError}</Text> : null}
            <Pressable
              ref={keepRef}
              testID="home-bin-keep"
              accessibilityRole="button"
              accessibilityLabel="Conservar"
              disabled={binBusy}
              onPress={() => { setConfirmBin(null); setBinError(null); }}
              style={[styles.sheetButton, { borderColor: palette.ink }]}
            >
              <Text style={[styles.sheetStrong, { color: palette.ink }]}>Conservar</Text>
            </Pressable>
            <Pressable
              testID="home-bin-confirm"
              accessibilityRole="button"
              accessibilityLabel="Mover a la papelera"
              disabled={binBusy}
              onPress={() => { void confirmMove(); }}
              style={[styles.sheetButton, { backgroundColor: palette.primaryBg }]}
            >
              <Text style={[styles.sheetStrong, { color: palette.primaryInk }]}>{binBusy ? 'Moviendo…' : 'Mover a la papelera'}</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
      {moved !== null ? (
        <View style={styles.binNoticeWrap}>
          <View testID="home-bin-notice" accessibilityLiveRegion="polite" style={styles.binNotice}>
            <Text style={[styles.sheetBody, { color: '#ffffff', flexShrink: 1 }]}>{`${moved.title}. ${BIN_NOTICE555}`}</Text>
            <Pressable
              ref={undoRef}
              testID="home-bin-undo"
              accessibilityRole="button"
              accessibilityLabel="Deshacer"
              disabled={moved.busy}
              onPress={() => { void undoMove(); }}
              style={styles.binUndo}
            >
              <Text style={[styles.sheetStrong, { color: '#ffdf9e' }]}>{moved.busy ? 'Restaurando…' : 'Deshacer'}</Text>
            </Pressable>
            {binError ? <Text accessibilityLiveRegion="polite" role="alert" style={[styles.sheetBody, { color: '#ffb5a8' }]}>{binError}</Text> : null}
          </View>
        </View>
      ) : null}
      {avisoPedido !== null ? (
        <View style={styles.orderNoticeWrap}>
          <View testID="home-order-notice" accessibilityLiveRegion="polite" style={styles.binNotice}>
            <Text
              accessibilityLiveRegion="polite"
              {...(avisoPedido.error === true ? { role: 'alert' } : {})}
              style={[styles.sheetBody, { color: avisoPedido.error === true ? '#ffd0c7' : '#ffffff', flexShrink: 1 }]}
            >
              {avisoPedido.texto}
            </Text>
            {avisoPedido.deshacer ? (
              <Pressable
                ref={orderUndoRef}
                testID="home-order-undo"
                accessibilityRole="button"
                accessibilityLabel="Deshacer"
                disabled={avisoPedido.busy === true}
                onPress={() => {
                  if (avisoPedido.busy === true) return;
                  void Promise.resolve(avisoPedido.deshacer?.()).catch(() => undefined);
                }}
                style={styles.binUndo}
              >
                <Text style={[styles.sheetStrong, { color: '#ffdf9e' }]}>{avisoPedido.busy === true ? 'Deshaciendo…' : 'Deshacer'}</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flex: 1, backgroundColor: 'transparent' },
  measure: { width: '100%' },
  body: { alignSelf: 'center' },
  layout: { flexDirection: 'row', alignItems: 'flex-start' },
  primary: { flexDirection: 'column' },
  confirmOverlay: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 40, backgroundColor: 'rgba(19,46,82,.5)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  confirmSheet: { width: '100%', maxWidth: 440, borderRadius: 24, borderWidth: 1, padding: 20, gap: 14 },
  sheetTitle: { fontFamily: 'Caslon400', fontSize: 24, lineHeight: 30 },
  sheetStrong: { fontFamily: 'Jakarta600', fontSize: 15.04, lineHeight: 21.6 },
  sheetBody: { fontFamily: 'Jakarta400', fontSize: 14.4, lineHeight: 21 },
  sheetButton: { minHeight: 48, borderWidth: 1, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  binNoticeWrap: { position: 'absolute', left: 20, right: 20, bottom: 20, zIndex: 45, alignItems: 'center' },
  orderNoticeWrap: { position: 'absolute', left: 20, right: 20, bottom: 84, zIndex: 46, alignItems: 'center' },
  binNotice: { maxWidth: 680, width: '100%', marginTop: 12, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: '#173653', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
  binUndo: { minHeight: 48, minWidth: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
});
