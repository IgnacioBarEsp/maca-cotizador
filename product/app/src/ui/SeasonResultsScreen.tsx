import { useLayoutEffect, useRef, useState } from 'react';
import { AccessibilityInfo, findNodeHandle, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { seasonDates, type Season, type SeasonOrderGroup } from '../../../shared/src/domain/season-report';
import { formatMoney, formatShopDate } from '../catalog/format';
import type { SessionApi } from '../shell/useSession';
import { Icon } from './art';
import { BackBar, Body, Button, displayTitle, editableInputLine, Heading, Notice, scalableSize, Screen, TextAction, Tap, useBack } from './kit';
import { SheetField } from './NewClientSheet';
import {
  defaultSeason, GROUP_NAMES, readOtherSeason, SEASON_KINDS, SEASON_NAMES, seasonDatesLine, seasonOrdersOf, seasonResultsView,
  type SeasonKind,
} from './seasonResults';
import { KeyboardRoom, Modal } from './sheet';
import { cappedSize, LARGE_TEXT, ONE_LINE_MAX_SCALE } from './textScale';
import { color, fontAssets, radius, space, TARGET, type } from './theme';

/**
 * «Resultados» (#66, P-27 C2): a reading screen opened from Pedidos. Nothing is written; the chosen season lives
 * while the screen is open. It shows no timer and no time spent quoting (D-052).
 */
export function SeasonResultsScreen({ api, today, onDone, onOpen, onQuote }: {
  api: SessionApi; today: Date; onDone: () => void; onOpen: (id: string, backLabel: string) => void; onQuote: () => void;
}) {
  const [season, setSeason] = useState<Season>(() => defaultSeason(today));
  const [group, setGroup] = useState<SeasonOrderGroup | null>(null);
  const [choosing, setChoosing] = useState(false);
  const title = useRef<View>(null);
  const orders = api.orderData?.orders ?? [];
  const quotes = api.quoteData?.quotes ?? [];
  const view = seasonResultsView(orders, quotes, season, today);
  const back = () => (group ? setGroup(null) : onDone());
  useBack(back, api.phase === 'lista' && !choosing);
  // The focus starts on the title of what just opened: «Resultados» or the list of one row.
  useLayoutEffect(() => {
    const node = title.current;
    if (!node) return;
    if (Platform.OS === 'web') (node as unknown as { focus?: () => void }).focus?.();
    else {
      const tag = findNodeHandle(node);
      if (tag !== null) AccessibilityInfo.setAccessibilityFocus(tag);
    }
  }, [group]);

  const titleText = group ? `${GROUP_NAMES[group]} · ${view.name}` : 'Resultados';
  const header = (
    <View ref={title} tabIndex={-1} accessible accessibilityRole="header" accessibilityLabel={titleText} style={styles.titleBox}>
      <Text style={styles.title}>{titleText}</Text>
    </View>
  );

  if (group) {
    const list = seasonOrdersOf(orders, season, today, group);
    return (
      <View style={styles.root}>
        <BackBar label="Resultados" onPress={back} />
        <Screen contentStyle={styles.content}>
          {header}
          <Body muted>{view.dates}</Body>
          <View style={styles.rows}>
            {list.map((order, index) => {
              const day = formatShopDate(order.deliveryDate, today);
              return (
                <Tap key={order.id} wide instant style={[styles.row, index > 0 && styles.rowBorder]}
                  accessibilityLabel={`Ver pedido ${order.folio}, ${order.description}, ${day}, ${formatMoney(order.totalCents)}`}
                  onPress={() => onOpen(order.id, 'Resultados')}>
                  <View style={styles.rowCopy}>
                    <Text style={styles.rowTitle}>{order.description}</Text>
                    <Text style={type.small}>{day} · {order.folio}</Text>
                  </View>
                  <Text style={styles.rowAmount}>{formatMoney(order.totalCents)}</Text>
                </Tap>
              );
            })}
          </View>
        </Screen>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <BackBar label="Pedidos" onPress={back} />
      <Screen contentStyle={styles.content}>
        {header}
        <Tap wide instant style={styles.season} accessibilityLabel={`Temporada: ${view.name}. ${view.dates}. Cambiar`}
          expanded={choosing} onPress={() => setChoosing(true)}>
          <View style={styles.seasonName}>
            <Text style={[styles.seasonText, editableInputLine]}>{view.name}</Text>
            {/* «▾» opens a choice here; «›» is kept for rows that lead to another screen (rule 6). */}
            <Text style={styles.caret} aria-hidden>▾</Text>
          </View>
          <Text style={type.small}>{view.dates}</Text>
        </Tap>
        {view.empty ? (
          <View style={styles.empty}>
            {/* Rule 4: the action weighs less than the data, so a text action; the dates are already in the season row. */}
            <Text style={styles.emptyTitle} accessibilityRole="header">Sin pedidos en {view.name}</Text>
            <TextAction label="Cotizar un ramo" onPress={onQuote} />
          </View>
        ) : <>
          <Heading>¿Cuánto vendí?</Heading>
          <View>
            {/* The amount stays on one line, so it grows at most 1.2× (P-07); the count wraps under it at 200 %. */}
            <View style={styles.soldLine} accessible accessibilityLabel={view.sold}>
              {/* The dot ends the amount's line, so at 200 % no line starts with it. */}
              <Text style={styles.big} maxFontSizeMultiplier={ONE_LINE_MAX_SCALE}>{view.soldAmount}<Text style={styles.soldCount}> ·</Text></Text>
              <Text style={styles.soldCount}>{view.soldCount}</Text>
            </View>
            {view.toReserve && <Body muted>{view.toReserve}</Body>}
          </View>
          <Heading>¿Cómo van los pedidos?</Heading>
          <View style={styles.rows}>
            {view.rows.map((row, index) => (
              <Tap key={row.group} wide instant style={[styles.row, index > 0 && styles.rowBorder]}
                accessibilityLabel={row.accessibilityLabel} onPress={() => setGroup(row.group)}>
                <Text style={[styles.rowTitle, styles.rowCopy]}>{row.label}</Text>
                <Text style={styles.rowAmount}>{row.count}</Text>
                <Icon name="chevron" size={15} tint={color.muted} />
              </Tap>
            ))}
          </View>
          <Heading>¿Cuántas cotizaciones se aceptaron?</Heading>
          <View style={styles.rows}>
            <View style={styles.row} accessible accessibilityLabel={view.quotes.accessibilityLabel}>
              <Text style={[styles.rowTitle, styles.rowCopy]}>{view.quotes.text}</Text>
            </View>
          </View>
          <Body muted>Los pedidos cuentan por su fecha de entrega.</Body>
        </>}
      </Screen>
      {choosing && <SeasonSheet season={season} today={today} onClose={() => setChoosing(false)}
        onChoose={(next) => { setSeason(next); setChoosing(false); }} />}
    </View>
  );
}

function SeasonSheet({ season, today, onClose, onChoose }: {
  season: Season; today: Date; onClose: () => void; onChoose: (season: Season) => void;
}) {
  const [kind, setKind] = useState<SeasonKind>(season.kind);
  const [from, setFrom] = useState(() => season.kind === 'otra' ? dayWords(season.start) : '');
  const [to, setTo] = useState(() => season.kind === 'otra' ? dayWords(season.end) : '');
  const [problem, setProblem] = useState<{ text: string; at: 'from' | 'to' } | null>(null);
  const fromInput = useRef<TextInput>(null);
  const toInput = useRef<TextInput>(null);
  useBack(onClose);
  const done = () => {
    if (kind !== 'otra') { onChoose({ kind }); return; }
    const read = readOtherSeason(from, to, today);
    if ('problem' in read) { setProblem({ text: read.problem, at: read.at }); (read.at === 'from' ? fromInput : toInput).current?.focus(); return; }
    onChoose(read);
  };
  const told = (at: 'from' | 'to') => (
    <View accessibilityLiveRegion="polite">{problem?.at === at && <View style={styles.told}><Notice tone="error">{problem.text}</Notice></View>}</View>
  );
  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose} aria-label={Platform.OS === 'web' ? 'Temporada' : undefined}>
      <KeyboardRoom style={styles.veil}>
        <SafeAreaView edges={['bottom']} style={styles.sheet} accessibilityViewIsModal={Platform.OS !== 'web'}>
          <ScrollView style={styles.sheetScroll} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.sheetFields}>
            <View style={styles.sheetTitleRow}>
              <Text accessibilityRole="header" maxFontSizeMultiplier={LARGE_TEXT} style={styles.sheetTitle}>Temporada</Text>
              <TextAction label="Cancelar" onPress={onClose} />
            </View>
            <View accessibilityRole="radiogroup" aria-label="Temporada">
              {SEASON_KINDS.map((option, index) => {
                const dates = option === 'otra' ? 'Tú eliges las fechas' : seasonDatesLine(...range(option, today));
                return (
                  <Tap key={option} wide instant accessibilityRole="radio" checked={kind === option}
                    accessibilityLabel={`${SEASON_NAMES[option]}, ${dates}`}
                    style={[styles.choice, index > 0 && styles.rowBorder]}
                    onPress={() => { setKind(option); setProblem(null); }}>
                    <View style={styles.check}>{kind === option && <Icon name="check" size={18} tint={color.ink} weight={2.4} />}</View>
                    <View style={styles.rowCopy}>
                      <Text style={styles.rowTitle}>{SEASON_NAMES[option]}</Text>
                      <Text style={type.small}>{dates}</Text>
                    </View>
                  </Tap>
                );
              })}
            </View>
            {kind === 'otra' && <>
              <View>
                <SheetField label="Entregas desde" inputRef={fromInput} textStyle={styles.written} value={from} autoCapitalize="none"
                  placeholder="20 de febrero" placeholderTextColor={color.muted} enterKeyHint="next" submitBehavior="submit"
                  onSubmitEditing={() => toInput.current?.focus()} onChangeText={(text) => { setFrom(text); setProblem(null); }} />
                {told('from')}
              </View>
              <View>
                <SheetField label="Hasta" inputRef={toInput} textStyle={styles.written} value={to} autoCapitalize="none"
                  placeholder="3 de marzo" placeholderTextColor={color.muted} enterKeyHint="done"
                  onSubmitEditing={done} onChangeText={(text) => { setTo(text); setProblem(null); }} />
                {told('to')}
              </View>
            </>}
          </ScrollView>
          <View style={styles.sheetAction}>
            <Button variant="outline" label="Listo" onPress={done} />
          </View>
        </SafeAreaView>
      </KeyboardRoom>
    </Modal>
  );
}

function range(kind: Exclude<SeasonKind, 'otra'>, today: Date): [string, string] {
  const { start, end } = seasonDates({ kind }, today);
  return [start, end];
}

function dayWords(iso: string): string {
  return seasonDatesLine(iso, iso).replace('Entregas del ', '');
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.cream },
  content: { gap: space.md },
  titleBox: { flexShrink: 1, minWidth: 0 },
  title: { ...displayTitle, flexShrink: 1, minWidth: 0 },
  season: { minHeight: TARGET, justifyContent: 'center', gap: 2, alignSelf: 'stretch' },
  seasonName: { flexDirection: 'row', alignItems: 'flex-end', gap: space.xs, minWidth: 0 },
  seasonText: { fontFamily: fontAssets.serif, fontSize: 22, lineHeight: 28, color: color.ink, flexShrink: 1, minWidth: 0 },
  caret: { flexShrink: 0, fontFamily: fontAssets.sans, fontSize: 15, lineHeight: 28, color: color.muted },
  soldLine: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: space.sm },
  big: { ...type.bigPrice, fontSize: cappedSize(type.bigPrice.fontSize, ONE_LINE_MAX_SCALE), lineHeight: cappedSize(type.bigPrice.lineHeight, ONE_LINE_MAX_SCALE), fontVariant: ['tabular-nums'] },
  soldCount: { ...type.title, flexShrink: 1, minWidth: 0 },
  empty: { gap: space.sm, paddingTop: space.md },
  emptyTitle: { ...type.title, flexShrink: 1, minWidth: 0 },
  rows: { borderTopWidth: 1, borderBottomWidth: 1, borderColor: color.line },
  row: { minHeight: TARGET, flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.sm },
  rowBorder: { borderTopWidth: 1, borderTopColor: color.line },
  rowCopy: { flex: 1, minWidth: 0, flexShrink: 1, gap: 2 },
  rowTitle: { fontFamily: fontAssets.serif, fontSize: 18, lineHeight: 24, color: color.ink },
  rowAmount: { flexShrink: 0, fontFamily: fontAssets.serif, fontSize: 18, lineHeight: 24, color: color.ink, fontVariant: ['tabular-nums'] },
  veil: { flex: 1, justifyContent: 'flex-end', backgroundColor: color.ink + '99' },
  sheet: { backgroundColor: color.cream, borderTopLeftRadius: radius.md, borderTopRightRadius: radius.md, maxHeight: '90%' },
  sheetScroll: { flexGrow: 0, flexShrink: 1 },
  sheetFields: { paddingHorizontal: space.xl, paddingTop: space.md, gap: space.md },
  sheetTitleRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: space.md },
  sheetTitle: { ...type.title, fontSize: cappedSize(type.title.fontSize, LARGE_TEXT), lineHeight: cappedSize(type.title.lineHeight, LARGE_TEXT), flexShrink: 1, minWidth: 0 },
  choice: { minHeight: TARGET, flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.sm },
  check: { width: 22, flexShrink: 0, alignItems: 'center' },
  written: { fontFamily: fontAssets.sans, fontSize: scalableSize(type.body.fontSize), color: color.text },
  told: { paddingTop: space.sm },
  sheetAction: { paddingHorizontal: space.xl, paddingTop: space.lg, paddingBottom: space.lg, gap: space.xs },
});
